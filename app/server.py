#!/usr/bin/env python3
"""SplitTime - motore locale.

Serve la console (PC) e la vista per l'iPad sulla rete locale e passa i
comandi in tempo reale. Non usa internet. Avvio:  python3 server.py
"""
import json
import os
import queue
import re
import secrets
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import threading
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import qr

PORT = int(os.environ.get("TIMER_PORT", "8080"))
APP_DIR = os.path.dirname(os.path.abspath(__file__))
WEB_DIR = os.path.join(APP_DIR, "web")
INSTALLED = os.environ.get("SPLITTIME_INSTALLATO") == "1"      # partito da avvio.py: finestra sua, senza Terminale, si aggiorna da solo
WINDOWS_APP = INSTALLED and os.name == "nt"
DATA_DIR = os.environ.get("SPLITTIME_DATI") or os.path.join(APP_DIR, "dati")
os.makedirs(DATA_DIR, exist_ok=True)
if os.path.exists(os.path.join(DATA_DIR, "telefoni.json")):      # lasciato dalle versioni precedenti
    os.remove(os.path.join(DATA_DIR, "telefoni.json"))
STATE_FILE = os.path.join(DATA_DIR, "stato.json")
SETTINGS_FILE = os.path.join(DATA_DIR, "impostazioni.json")
SCREENS_FILE = os.path.join(DATA_DIR, "schermi.json")      # schermi via cavo scelti: il timer ci torna da solo
CODE_SEC = 600       # il codice per collegare un telecomando vale 10 minuti
ALONE_SEC = 60       # console chiusa da un minuto: i telecomandi si scollegano
QUIT_SEC = 30        # su Windows: finestra chiusa e niente in corso, il programma si chiude da solo
FIRST_SEC = 600      # la prima finestra può metterci molto (antivirus, Edge mai aperto): si aspetta con calma
RETRY_SEC = (20, 40, 60)      # nessuna finestra si è collegata: si riprova ad aprirla
FORGOT_SEC = 6 * 3600      # idem con un'adunanza lasciata aperta
WATCH_SEC = 5        # ogni quanto si controllano gli schermi via cavo
MAX_WRONG = 5        # dopo 5 codici sbagliati se ne crea uno nuovo

TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".webmanifest": "application/manifest+json",
    ".json": "application/json",
}


def load_json(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def save_json(path, data):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


lock = threading.Lock()
state = load_json(STATE_FILE, {"meeting": None, "run": None, "rev": 0})
settings = load_json(SETTINGS_FILE, {})


def say(**t):
    """Avviso nella lingua scelta; la prima volta in quella di Windows, se SplitTime la conosce, altrimenti in italiano."""
    lang = settings.get("lingua")
    if not lang:
        try:
            import locale
            lang = (locale.getdefaultlocale()[0] or "it")[:2].lower()
        except Exception:
            lang = "it"
    return t.get(lang, t["it"])
subscribers = set()
ipads = set()      # viste iPad collegate in questo momento
consoles = set()   # console aperte su questo computer
screens = {}       # timer aperto su uno schermo collegato con il cavo: coda -> schermo
phones = {}        # telecomandi abbinati: chiave segreta -> {"nome"}. Solo in memoria: chiuso il programma, tutti scollegati
online = {}        # telecomandi aperti in questo momento: coda -> chiave
visit = {"ora": 0, "https": False}      # ultimo dispositivo arrivato dalla rete
pairing = {"code": None, "until": 0, "wrong": 0}


def new_code():
    pairing.update(code=f"{secrets.randbelow(10000):04d}", until=time.time() + CODE_SEC, wrong=0)


def phone_name(agent, touch=False):
    """Nome del dispositivo. L'iPad si presenta come un Mac: lo distingue lo schermo a tocco."""
    kinds = {"iPhone": "iPhone", "iPad": "iPad", "Android": "Android", "Macintosh": "iPad" if touch else "Mac",
             "Windows": "PC Windows", "CrOS": "Chromebook"}
    kind = next((name for key, name in kinds.items() if key in agent), "Dispositivo")
    used = {p["nome"] for p in phones.values()}
    return next(x for x in [kind] + [f"{kind} {i}" for i in range(2, 99)] if x not in used)


def forget(keys):
    """Scollega dei telecomandi e li riporta alla schermata del codice."""
    for k in list(keys):
        phones.pop(k, None)
        for q in [q for q, key in online.items() if key == k]:
            q.put("event: via\ndata: 1\n\n")
            del online[q]


def busy():
    meeting, phase = state.get("meeting"), (state.get("run") or {}).get("phase")
    return bool(meeting) and (phase == "item" if meeting.get("tpl") == "libero" else phase != "done")


def watch_consoles():
    """Se la console resta chiusa per un minuto, e non c'è niente in corso, i telecomandi si scollegano."""
    last = time.time()
    while True:
        time.sleep(5)
        with lock:
            if consoles or busy():
                last = time.time()
            elif time.time() - last > ALONE_SEC and phones:
                forget(phones)


class Life:
    """Programma installato: quando aprire la finestra e quando spegnersi."""
    httpd = None
    opened = False            # almeno una finestra si è collegata
    last = time.time()        # ultima volta che c'era una finestra aperta
    updates = None
    restarting = False        # «Aggiorna adesso»: questa copia lascia il posto alla versione nuova
    rejoin = False            # questa copia prende il posto di una con la finestra aperta
    show = staticmethod(lambda attempt=0: None)

    @classmethod
    def open(cls):
        """Aperto di nuovo con un doppio clic mentre è già acceso."""
        if cls.restarting:
            return "chiudo"
        with lock:
            free, window = not busy(), bool(consoles)
            cls.last = time.time()
        if free and cls.updates and cls.updates.ready():      # c'è una versione nuova pronta e niente in corso: questa lascia il posto
            cls.restarting = True
            journal("lascio il posto alla versione nuova")
            threading.Thread(target=lambda: (time.sleep(.2), cls.httpd.shutdown()), daemon=True).start()
            return "ricollega" if window else "chiudo"      # con la finestra aperta, quella si ricollega da sola
        if window:
            return "davanti"      # la finestra c'è già: la riporta davanti chi ha fatto doppio clic
        cls.show()
        return "aperto"

    @classmethod
    def restart(cls):
        """Riparte subito con la versione nuova. La finestra resta: si ricollega da sola e si ricarica."""
        launcher = os.environ.get("SPLITTIME_AVVIO") or os.path.join(os.path.dirname(sys.executable), "avvio.py")
        if not os.path.isfile(launcher):
            return "avvio"
        cls.restarting = True
        args = [sys.executable, launcher, "--riavvio"] + (["--no-browser"] if "--no-browser" in sys.argv else [])
        try:
            subprocess.Popen(args, cwd=os.path.dirname(launcher), stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                             creationflags=0x00000208 if os.name == "nt" else 0, close_fds=True)
        except OSError:
            cls.restarting = False
            return "avvio"
        journal("aggiorno adesso")
        threading.Thread(target=lambda: (time.sleep(.4), cls.httpd.shutdown()), daemon=True).start()
        return None

    @classmethod
    def first_window(cls):
        """Apre la finestra quando il motore risponde davvero; se non si collega, riprova, alla fine con il browser normale."""
        if "--riavvio" in sys.argv or Life.rejoin:      # la finestra di prima si ricollega da sola: se ne apre una solo se non arriva
            end = time.time() + 15
            while time.time() < end and not cls.opened:
                time.sleep(.3)
            if cls.opened:
                return journal("finestra ricollegata")
        for _ in range(60):
            try:
                with socket.create_connection(("127.0.0.1", PORT), timeout=2) as s:
                    s.sendall(b"GET /api/time HTTP/1.0\r\nHost: localhost\r\n\r\n")
                    if s.recv(20).startswith(b"HTTP/"):
                        break
            except OSError:
                pass
            time.sleep(.25)
        for attempt, wait in enumerate(RETRY_SEC):
            journal(f"apro la finestra, tentativo {attempt + 1}")
            cls.show(attempt)
            end = time.time() + wait
            while time.time() < end:
                if cls.opened:
                    return journal("finestra aperta")
                time.sleep(.3)
        journal("nessuna finestra si è collegata")

    @classmethod
    def seen(cls):
        """Una console si è collegata."""
        cls.last = time.time()
        if not cls.opened:
            cls.opened = True
            if cls.updates:
                threading.Thread(target=cls.updates.good, daemon=True).start()

    @classmethod
    def quit_when_closed(cls):
        """Senza Terminale il programma si chiude chiudendo la finestra; con un'adunanza in corso resta acceso, così il podio non si ferma."""
        while True:
            time.sleep(2)
            with lock:
                if consoles:
                    cls.last = time.time()
                wait = FORGOT_SEC if busy() else QUIT_SEC if cls.opened else FIRST_SEC
            if time.time() - cls.last > wait:
                return cls.httpd.shutdown()


def journal(text):
    """Poche righe su com'è andato l'avvio, nella cartella dei dati."""
    if not INSTALLED:
        return
    try:
        path = os.path.join(DATA_DIR, "avvio.txt")
        big = os.path.exists(path) and os.path.getsize(path) > 200000
        with open(path, "w" if big else "a", encoding="utf-8") as f:
            f.write(time.strftime("%d/%m/%Y %H:%M:%S  ") + text + "\n")
    except OSError:
        pass


def broadcast():
    msg = json.dumps(state, ensure_ascii=False)
    for q in list(subscribers):
        q.put("data: " + msg + "\n\n")


def local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))  # nessun pacchetto viene inviato
        return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"
    finally:
        s.close()


def local_hostname():
    if sys.platform == "darwin":
        try:
            name = subprocess.check_output(["scutil", "--get", "LocalHostName"], text=True).strip()
            return name + ".local"
        except Exception:
            pass
    return socket.gethostname().split(".")[0] + ".local"


def web_version():
    """Cambia quando si aggiornano le pagine: l'iPad se ne accorge e si ricarica."""
    return str(max(os.stat(os.path.join(d, f)).st_mtime_ns for d, _, names in os.walk(WEB_DIR) for f in names))      # anche le lingue


class Handler(BaseHTTPRequestHandler):
    server_version = "TimerAdunanze/0.1"

    def log_message(self, *args):
        pass

    def parse_request(self):
        """Ricorda l'ultimo dispositivo arrivato dalla rete: la console dice se il tablet riesce a raggiungere il programma."""
        secure = self.raw_requestline[:1] == b"\x16"      # ha provato con https, che qui non c'è
        if not self.is_local():
            visit.update(ora=time.time() * 1000, https=secure)
        if secure:
            self.close_connection = True
            return False
        return super().parse_request()

    # --- risposte ---
    def send_body(self, code, body, ctype):
        if isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def send_json(self, obj, code=200):
        self.send_body(code, json.dumps(obj, ensure_ascii=False), "application/json; charset=utf-8")

    def send_file(self, rel):
        full = os.path.normpath(os.path.join(WEB_DIR, rel))
        if not full.startswith(WEB_DIR + os.sep) or not os.path.isfile(full):
            return self.send_body(404, "Non trovato", "text/plain; charset=utf-8")
        with open(full, "rb") as f:
            data = f.read()
        self.send_body(200, data, TYPES.get(os.path.splitext(full)[1], "application/octet-stream"))

    # --- chi può comandare: questo computer e i telecomandi abbinati ---
    def is_local(self):
        here = self.client_address[0]
        return here.startswith("127.") or here == self.connection.getsockname()[0]

    def phone_key(self):
        for part in self.headers.get("Cookie", "").split(";"):
            name, _, value = part.strip().partition("=")
            if name == "telefono" and value in phones:
                return value
        return None

    def same_site(self):
        """Rifiuta i comandi mandati da altri siti aperti nel browser."""
        origin = self.headers.get("Origin")
        return not origin or urlparse(origin).netloc == self.headers.get("Host")

    # --- GET ---
    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/":
            return self.send_file("console.html" if self.is_local() else "telefono.html")
        if path in ("/tel", "/tel/"):
            return self.send_file("telefono.html")
        if path == "/api/telefono":
            with lock:
                return self.send_json({"abbinato": self.phone_key() is not None})
        if path == "/api/telefoni":
            if not self.is_local():
                return self.send_json({"error": "non permesso"}, 403)
            with lock:
                if time.time() > pairing["until"]:
                    new_code()
                here = set(online.values())
                url = f"http://{local_ip()}:{PORT}/tel"
                return self.send_json({
                    "codice": pairing["code"], "indirizzo": url, "qr": qr.svg(url),
                    "telefoni": [{"id": k[:8], "nome": p["nome"], "attivo": k in here} for k, p in phones.items()],
                })
        if path.lower().rstrip("/") in ("/timer", "/ipad"):      # /ipad: indirizzo di prima, vale ancora
            return self.send_file("ipad.html")
        if path == "/api/time":
            return self.send_json({"now": time.time() * 1000})
        if path == "/api/state":
            with lock:
                return self.send_json(state)
        if path == "/api/settings":
            with lock:
                return self.send_json(settings)
        if path == "/api/info":
            ip, host = local_ip(), local_hostname()
            return self.send_json({
                "host": host, "ip": ip, "port": PORT,
                "urls": [f"http://{host}:{PORT}/timer", f"http://{ip}:{PORT}/timer"],
                "qr": qr.svg(f"http://{ip}:{PORT}/timer"),
                "schermo": os.name == "nt",      # «Sistema lo schermo» c'è solo su Windows
            })
        if path == "/api/ipad":
            with lock:
                return self.send_json({"collegati": len(ipads), "schermi": len(screens), "telefoni": len(set(online.values())), "versione": web_version(), "visita": visit, "lingua": settings.get("lingua") or ""})
        if path == "/api/versione":
            return self.send_json(Life.updates.info() if Life.updates else {})
        if path == "/api/schermi":
            if not self.is_local():
                return self.send_json({"error": "non permesso"}, 403)
            try:
                return self.send_json({"schermi": Monitors.list()})
            except Exception:
                return self.send_json({"schermi": None})      # sistema sconosciuto: finestra da spostare a mano
        if path == "/api/events":
            return self.events(urlparse(self.path).query)
        return self.send_file(path.lstrip("/"))

    def events(self, query=""):
        """Server-Sent Events: invia lo stato a ogni cambiamento."""
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        q = queue.Queue()
        with lock:
            subscribers.add(q)
            if "ruolo=ipad" in query:
                ipads.add(q)
            if "ruolo=schermo" in query:
                screens[q] = parse_qs(query).get("id", [""])[0]
            if "ruolo=console" in query and self.is_local():
                consoles.add(q)
                Life.seen()
            if "ruolo=telefono" in query:
                if self.phone_key():
                    online[q] = self.phone_key()
                else:                      # il programma è stato riavviato: serve di nuovo il codice
                    q.put("event: via\ndata: 1\n\n")
            first = json.dumps(state, ensure_ascii=False)
        try:
            self.wfile.write(f"retry: 1500\ndata: {first}\n\n".encode("utf-8"))
            self.wfile.flush()
            while True:
                try:
                    out = q.get(timeout=3)
                except queue.Empty:
                    out = ": ping\n\n"
                self.wfile.write(out.encode("utf-8"))
                self.wfile.flush()
        except OSError:
            pass
        finally:
            with lock:
                subscribers.discard(q)
                ipads.discard(q)
                screens.pop(q, None)
                consoles.discard(q)
                online.pop(q, None)

    # --- POST ---
    def do_POST(self):
        global state, settings
        path = urlparse(self.path).path
        if not self.same_site():
            return self.send_json({"error": "non permesso"}, 403)
        try:
            n = int(self.headers.get("Content-Length", 0))
            if n > 1_000_000:
                raise ValueError
            data = json.loads(self.rfile.read(n) or b"null")
        except Exception:
            return self.send_json({"error": "json non valido"}, 400)
        if path == "/api/telefono":
            return self.pair(data)
        with lock:
            allowed = self.is_local() or (path == "/api/state" and self.phone_key())
        if not allowed:
            return self.send_json({"error": "non collegato"}, 401)
        if not isinstance(data, dict):
            return self.send_json({"error": "dati non validi"}, 400)
        if path == "/api/state":
            with lock:
                # PC e telefono insieme: vale il primo comando, l'altro riceve lo stato aggiornato
                if data.get("rev") != state.get("rev", 0) + 1:
                    return self.send_json(state, 409)
                state = data
                save_json(STATE_FILE, state)
                broadcast()
            return self.send_json({"ok": True})
        if path == "/api/settings":
            with lock:
                settings = data
                save_json(SETTINGS_FILE, settings)
            return self.send_json({"ok": True})
        if path == "/api/schermo":
            key = str(data.get("id", ""))
            if data.get("riprova") is True:      # la finestra non riempiva lo schermo: si riapre, la scelta non cambia
                error = Monitors.open(key, True)
            else:
                error = Monitors.choose(key, bool(data.get("apri")))
            return self.send_json({"error": error} if error else {"ok": True})
        if path == "/api/apri":
            if INSTALLED and isinstance(data, dict) and data.get("account"):
                import windows
                if data["account"] != windows.account():      # la finestra si aprirebbe nell'altro account, dove non la vede
                    return self.send_json({"fatto": "altro account"})
            return self.send_json({"fatto": Life.open()})
        if path == "/api/sistema":      # «Sistema lo schermo» (non è /api/schermo, che è lo schermo del podio)
            if os.name != "nt":
                return self.send_json({"error": "windows"})
            if not self.is_local():      # solo dal computer, non dal telefono
                return self.send_json({"error": "non permesso"}, 403)
            import schermo
            import windows
            data = data if isinstance(data, dict) else {}
            try:
                if data.get("controlla"):      # c'è già la riunione di Zoom?
                    return self.send_json({"riunione": schermo.meeting(windows.console_windows())})
                if data.get("elenco"):      # i programmi aperti, per sceglierne uno
                    return self.send_json({"programmi": schermo.programs(windows.console_windows())})
                posti = [str(p) for p in data.get("posti") or [] if isinstance(p, str)][:4]
                return self.send_json(schermo.arrange(windows.console_windows(), str(data.get("forma") or "grande"), posti,
                                                      bool(data.get("apri", True)), layout=str(data.get("layout") or "")))
            except Exception as e:
                journal(f"sistema lo schermo: {e!r}")
                return self.send_json({"error": "errore"})
        if path == "/api/riavvia" and Life.updates:
            if not Life.updates.ready():
                return self.send_json({"error": "niente"})
            with lock:
                if busy():
                    return self.send_json({"error": "adunanza"})
            error = Life.restart()
            return self.send_json({"error": error} if error else {"ok": True})
        if path == "/api/aggiorna" and Life.updates:
            return self.send_json(Life.updates.check())
        if path == "/api/telefoni/nuovo":
            with lock:
                new_code()
            return self.send_json({"ok": True})
        if path == "/api/telefoni/togli":
            with lock:
                forget([k for k in phones if k[:8] == data.get("id")])
            return self.send_json({"ok": True})
        return self.send_json({"error": "non trovato"}, 404)

    def pair(self, data):
        """Abbina un telecomando con il codice mostrato sul computer."""
        code = str(data.get("codice", "")) if isinstance(data, dict) else ""
        with lock:
            if not pairing["code"] or time.time() > pairing["until"]:
                return self.send_json({"error": "scaduto"}, 403)
            if not secrets.compare_digest(code.encode(), pairing["code"].encode()):
                pairing["wrong"] += 1
                if pairing["wrong"] >= MAX_WRONG:
                    new_code()
                return self.send_json({"error": "sbagliato"}, 403)
            key = self.phone_key() or secrets.token_hex(24)
            phones.setdefault(key, {"nome": phone_name(self.headers.get("User-Agent", ""), data.get("tocco") is True)})
            new_code()
        self.send_response(200)
        self.send_header("Set-Cookie", f"telefono={key}; Path=/; HttpOnly; SameSite=Strict")
        self.send_header("Content-Length", "2")
        self.end_headers()
        self.wfile.write(b"{}")


class Monitors:
    """Il timer a schermo intero sugli schermi collegati con il cavo: per ognuno una finestra di Chrome o Edge tutta sua."""
    windows = {}      # schermo -> (processo, cartella temporanea)
    guard = threading.RLock()
    fixed = [str(k) for k in load_json(SCREENS_FILE, []) or []]      # schermi scelti, ricordati anche a programma chiuso
    closing = False

    @staticmethod
    def browser():
        if sys.platform == "darwin":
            names = [f"{base}/{n}.app/Contents/MacOS/{n}" for n in ("Google Chrome", "Microsoft Edge", "Brave Browser")
                     for base in ("/Applications", os.path.expanduser("~/Applications"))]
        elif os.name == "nt":
            bases = [os.environ.get(k) for k in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA")]
            names = [os.path.join(b, n) for n in (r"Microsoft\Edge\Application\msedge.exe", r"Google\Chrome\Application\chrome.exe")
                     for b in bases if b]
        else:
            names = [p for p in map(shutil.which, ("google-chrome", "chromium", "microsoft-edge")) if p]
        return next((p for p in names if os.path.exists(p)), None)

    @staticmethod
    def found():
        """Tutti gli schermi: (nome, x, y, larghezza, altezza, principale)."""
        if sys.platform == "darwin":
            js = ('ObjC.import("AppKit"); JSON.stringify($.NSScreen.screens.js.map(s => { const f = s.frame;'
                  ' return [s.localizedName.js, f.origin.x, f.origin.y, f.size.width, f.size.height]; }))')
            out = subprocess.run(["osascript", "-l", "JavaScript", "-e", js], capture_output=True, text=True, timeout=10).stdout
            rows = json.loads(out)      # il primo è quello principale; il Mac misura dal basso, le finestre dall'alto
            return [(re.sub(r"\s*\*\d+$", "", n), int(x), int(rows[0][4] - y - h), int(w), int(h), i == 0)
                    for i, (n, x, y, w, h) in enumerate(rows)]
        if os.name == "nt":
            import ctypes
            from ctypes import wintypes
            user32, rows = ctypes.windll.user32, []

            class Info(ctypes.Structure):
                _fields_ = [("size", wintypes.DWORD), ("area", wintypes.RECT), ("work", wintypes.RECT),
                            ("flags", wintypes.DWORD), ("device", wintypes.WCHAR * 32)]

            class Device(ctypes.Structure):
                _fields_ = [("size", wintypes.DWORD), ("name", wintypes.WCHAR * 32), ("text", wintypes.WCHAR * 128),
                            ("flags", wintypes.DWORD), ("id", wintypes.WCHAR * 128), ("key", wintypes.WCHAR * 128)]
            kind = ctypes.WINFUNCTYPE(ctypes.c_int, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p)

            def each(monitor, _dc, _rect, _data):
                info, device = Info(), Device()
                info.size, device.size = ctypes.sizeof(info), ctypes.sizeof(device)
                user32.GetMonitorInfoW(ctypes.c_void_p(monitor), ctypes.byref(info))
                named = user32.EnumDisplayDevicesW(info.device, 0, ctypes.byref(device), 0)
                a, name = info.area, device.text if named else ""
                rows.append((name if name and "PnP" not in name else "", a.left, a.top, a.right - a.left, a.bottom - a.top, bool(info.flags & 1)))
                return 1
            user32.EnumDisplayMonitors(None, None, kind(each), 0)
            return rows
        raise NotImplementedError

    @classmethod
    def list(cls):
        """Gli schermi per la console, da sinistra a destra come sulla scrivania."""
        rows = sorted(cls.found(), key=lambda r: (not r[5], r[1], r[2]))
        with lock:
            here = set(screens.values())
        out, count = [], {}
        for i, (name, x, y, w, h, main) in enumerate(rows):
            name = name or f"Schermo {i + 1}"
            count[name] = count.get(name, 0) + 1      # due schermi dello stesso modello restano distinti
            mark = name if count[name] == 1 else f"{name} ({count[name]})"
            out.append({"id": f"{x},{y}", "nome": mark, "numero": i, "x": x, "y": y, "larghezza": w, "altezza": h,
                        "principale": main, "aperto": f"{x},{y}" in here, "fisso": mark in cls.fixed})
        return out

    @classmethod
    def choose(cls, key, on):
        """Scelta fatta sulla console: lo schermo resta impostato finché non lo si toglie da lì."""
        with cls.guard:
            error = cls.open(key) if on else cls.close(key)
            if not error:
                try:
                    name = next((m["nome"] for m in cls.list() if m["id"] == key), None)
                except Exception:
                    name = None
                if name:
                    cls.fixed = [n for n in cls.fixed if n != name] + ([name] if on else [])
                    save_json(SCREENS_FILE, cls.fixed)
        return error

    @classmethod
    def watch(cls):
        """Riporta il timer sugli schermi scelti: all'avvio, o quando si ricollega il cavo. Se il cavo si stacca, chiude la finestra."""
        gone, crashes = {}, {}
        time.sleep(2.5)      # una finestra già aperta fa in tempo a ricollegarsi
        while True:
            try:
                with cls.guard:
                    if cls.closing:
                        return
                    now = cls.list() if cls.fixed or cls.windows else []
                    here = {m["id"] for m in now if not m["principale"]}
                    for key in list(cls.windows):
                        gone[key] = 0 if key in here else gone.get(key, 0) + 1
                        if now and gone[key] >= 2:
                            cls._close(key)
                    for m in now:
                        key = m["id"]
                        if m["principale"] or not m["fisso"] or m["aperto"]:
                            continue
                        proc = cls.windows.get(key, (None,))[0]
                        if proc:      # chiusa a mano: si rispetta. Si riapre solo se il browser si è bloccato
                            if not proc.poll() or crashes.get(key, 0) >= 3:
                                continue
                            crashes[key] = crashes.get(key, 0) + 1
                        cls.open(key)
            except Exception:
                pass      # elenco degli schermi non disponibile in questo momento
            time.sleep(WATCH_SEC)

    @classmethod
    def open(cls, key, again=False):
        with cls.guard:
            cls._close(key)
            try:
                place = next((m for m in cls.list() if m["id"] == key and not m["principale"]), None)
            except Exception:
                return "browser"
            if not place:
                return "schermo"
            exe = cls.browser()
            if not exe:
                return "browser"
            folder = tempfile.mkdtemp(prefix="timer-schermo-")
            try:
                proc = subprocess.Popen(
                    [exe, f"--user-data-dir={folder}", "--no-first-run", "--no-default-browser-check", "--disable-sync",
                     f"--window-position={place['x']},{place['y']}", f"--window-size={place['larghezza']},{place['altezza']}", "--kiosk",
                     f"--app=http://localhost:{PORT}/timer?schermo=pieno&id={key}{'&riprova=1' if again else ''}"],
                    stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            except OSError:
                shutil.rmtree(folder, ignore_errors=True)
                return "browser"
            cls.windows[key] = (proc, folder)
        return None

    @classmethod
    def close(cls, key=None):
        """Chiude il timer su uno schermo, o su tutti."""
        with cls.guard:
            cls.closing = cls.closing or key is None
            for k in [key] if key else list(cls.windows):
                cls._close(k)

    @classmethod
    def _close(cls, key):
        proc, folder = cls.windows.pop(key, (None, None))
        if proc and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(4)
            except subprocess.TimeoutExpired:
                proc.kill()
        if folder:
            shutil.rmtree(folder, ignore_errors=True)
        with lock:
            for q in [q for q, k in screens.items() if k == key]:
                del screens[q]


def stop(*_):
    raise KeyboardInterrupt


class Server(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 64      # alla prima apertura arrivano molte richieste insieme
    # su Windows «reuse» farebbe partire due copie del programma sulla stessa porta
    allow_reuse_address = os.name != "nt"

    def server_bind(self):
        if os.name == "nt":
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


class OtherAccount(Exception):
    """SplitTime è aperto in un altro account di questo computer."""


def not_a_start():
    """Il programma era già aperto: per una versione scaricata non conta come tentativo."""
    mine = os.environ.get("SPLITTIME_VERSIONE_SCARICATA")
    if mine:
        from aggiorna import Updates
        tries = Updates(DATA_DIR, dict, busy)
        tries.trials({mine: max(0, tries.trials().get(mine, 0) - 1)})


def reserve():
    """Prende la porta. Se è occupata può essere una copia che si sta chiudendo: si aspetta qualche secondo.
    Restituisce None se SplitTime è già aperto."""
    for attempt in range(40 if INSTALLED else 1):
        try:
            return Server((os.environ.get("TIMER_HOST", "0.0.0.0"), PORT), Handler)
        except OSError:
            if INSTALLED:
                import windows
                done = windows.call(PORT, "/api/apri", {"account": windows.account()}).get("fatto")
                if done == "altro account":
                    raise OtherAccount
                if done == "davanti":
                    if not windows.bring_front():
                        Life.show()
                    return None
                if done == "aperto":
                    return None
                if done == "ricollega":
                    Life.rejoin = True
            if attempt == (39 if INSTALLED else 0):
                raise
            time.sleep(.3)


def main():
    if INSTALLED:
        import windows
        Life.show = staticmethod(lambda attempt=0: windows.open_window(Monitors.browser() if attempt < len(RETRY_SEC) - 1 else None, PORT, DATA_DIR, attempt))
        journal("avvio")
    else:
        Life.show = staticmethod(lambda attempt=0: webbrowser.open(f"http://localhost:{PORT}/"))
    try:
        httpd = Life.httpd = reserve()
    except OtherAccount:
        not_a_start()
        journal("aperto in un altro account")
        if WINDOWS_APP:
            windows.message(say(it="SplitTime è già aperto in un altro account di questo computer.\n\nChiudilo lì, poi riprova.",
                                en="SplitTime is already open in another account on this computer.\n\nClose it there, then try again.",
                                es="SplitTime ya está abierto en otra cuenta de esta computadora.\n\nCiérralo allí y vuelve a intentarlo.",
                                pt="O SplitTime já está aberto em outra conta deste computador.\n\nFeche-o lá e tente de novo.",
                                fr="SplitTime est déjà ouvert dans un autre compte de cet ordinateur.\n\nFerme-le là-bas, puis réessaie.",
                                de="SplitTime ist bereits in einem anderen Konto auf diesem Computer geöffnet.\n\nSchließ es dort und versuch es dann noch einmal.",
                                ro="SplitTime este deja deschis în alt cont pe acest calculator.\n\nÎnchide-l acolo, apoi încearcă din nou.",
                                sq="SplitTime është tashmë i hapur në një llogari tjetër të këtij kompjuteri.\n\nMbylle atje, pastaj provo përsëri."))
        return
    except OSError:
        if WINDOWS_APP:
            journal("porta occupata")
            return windows.message(say(it=f"Un altro programma sta usando la porta {PORT}, quindi SplitTime non può partire.\n\nChiudi l'altro programma o riavvia il computer, poi riprova.",
                                       en=f"Another program is using port {PORT}, so SplitTime can't start.\n\nClose the other program or restart the computer, then try again.",
                                       es=f"Otro programa está usando el puerto {PORT}, así que SplitTime no puede iniciarse.\n\nCierra el otro programa o reinicia la computadora y vuelve a intentarlo.",
                                       pt=f"Outro programa está usando a porta {PORT}, então o SplitTime não pode iniciar.\n\nFeche o outro programa ou reinicie o computador e tente de novo.",
                                       fr=f"Un autre programme utilise le port {PORT}, donc SplitTime ne peut pas démarrer.\n\nFerme l’autre programme ou redémarre l’ordinateur, puis réessaie.",
                                       de=f"Ein anderes Programm nutzt den Port {PORT}, deshalb kann SplitTime nicht starten.\n\nSchließ das andere Programm oder starte den Computer neu und versuch es dann noch einmal.",
                                       ro=f"Alt program folosește portul {PORT}, așa că SplitTime nu poate porni.\n\nÎnchide celălalt program sau repornește calculatorul, apoi încearcă din nou.",
                                       sq=f"Një program tjetër po përdor portën {PORT}, prandaj SplitTime nuk mund të niset.\n\nMbyll programin tjetër ose rinis kompjuterin, pastaj provo përsëri."), error=True)
        print(f"La porta {PORT} è già in uso: forse il timer è già aperto.")
        Life.show()
        return
    if httpd is None:
        not_a_start()
        return journal("era già aperto")
    quiet = "--no-browser" in sys.argv
    if INSTALLED:
        from aggiorna import Updates
        Life.updates = Updates(DATA_DIR, lambda: settings, busy)
        if not quiet:
            threading.Thread(target=Life.updates.watch, daemon=True).start()
    threading.Thread(target=watch_consoles, daemon=True).start()
    threading.Thread(target=Monitors.watch, daemon=True).start()
    if not quiet:
        Life.last = time.time()
        threading.Thread(target=Life.first_window if INSTALLED else lambda: (time.sleep(.6), Life.show()), daemon=True).start()
        if INSTALLED:
            threading.Thread(target=Life.quit_when_closed, daemon=True).start()
    if WINDOWS_APP:
        windows.stay_awake()
    for name in ("SIGTERM", "SIGHUP", "SIGBREAK"):      # chiusura della finestra: si chiude anche il secondo schermo
        if hasattr(signal, name):
            signal.signal(getattr(signal, name), stop)
    if not INSTALLED:
        threading.Thread(target=welcome, daemon=True).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        Monitors.close()
        httpd.server_close()


def welcome():
    ip, host = local_ip(), local_hostname()
    print("=" * 60)
    print("  SPLITTIME - in funzione")
    print(f"  Console (questo computer):  http://localhost:{PORT}/")
    print(f"  Timer sul podio:  http://{host}:{PORT}/timer")
    print(f"     oppure  http://{ip}:{PORT}/timer")
    print("  Per chiudere: chiudi questa finestra (o Ctrl+C)")
    print("=" * 60, flush=True)


if __name__ == "__main__":
    main()
