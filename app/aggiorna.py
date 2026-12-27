"""SplitTime - aggiornamenti automatici.

Con internet controlla se c'è una versione nuova, la scarica in sottofondo e la prepara: parte all'apertura successiva.
Senza internet non succede niente. Si accettano solo pacchetti firmati con la chiave di SplitTime."""
import hashlib
import io
import json
import os
import re
import shutil
import ssl
import subprocess
import threading
import time
import urllib.request
import zipfile

from versione import VERSIONE
try:
    from versione import NOVITA
except ImportError:      # versioni di prima
    NOVITA = []

HOME = os.environ.get("SPLITTIME_AGGIORNAMENTI") or "https://github.com/SplitTime-app/SplitTime/releases"
CHANNELS = {"tutti": HOME + "/latest/download/", "prova": HOME + "/download/prova/"}
KEY = 0xE5DFC9E78492E798E451A9BA7ED20FD179237B06825E0961464745A6C46488BE43EE7AED34DBD7CB0D614A74231835B25803E540A90255E3BDF152001E626472085485F5587975BDBA13A3F9C42EDF1A48F8A6F715552630C9455F6C19C97515D894DDCEE3461F84C083CC1670AB4923C1148BCDA5E598047C0E820072E646FA86BA64953C15CD1950FE6F3801D16293C190A3D9E75F5B3532DD8E876861F1E7252D7C21401C7FAEB2704AF55DE97A7C97AC0FB3475660AD6AC9413F5761D2C152E671DD1B5A24436009EA9B0B10D996407EB309420E14385546573007ACFF3E781B9E5B0B1EB24961F8C28DB76D98F6BDBB4DE72F72A119217EE0EB279AE57BD4624465E948A51EED6259C524DB51A0E3C2BAFA3F8175364567171D9295E821FC515CD7EB358C20E0ADB0A682C204D92668B851ED69A92DB6227A989C3263D08B4C6E3F926EBA2B400E402AB0DC5161E2621607C52BDFC687535D963E9AC12111FFCBEB2EF99AD0CCA3444D776E02235F1FB8FCFD258689A57B62CD8A166D7B      # parte pubblica della chiave: serve solo a controllare la firma
EVERY = 6 * 3600
MAX_INFO, MAX_ZIP = 20_000, 30_000_000
# SHA-256 dentro una firma RSA (PKCS#1 v1.5)
PREFIX = bytes.fromhex("3031300d060960864801650304020105000420")


def number(version):
    if not re.fullmatch(r"\d{1,4}\.\d{1,4}\.\d{1,4}", str(version)):
        raise ValueError("versione non valida")
    return tuple(int(x) for x in version.split("."))


def signed(data, signature, key=KEY):
    """True se la firma è stata fatta con la chiave di SplitTime."""
    size = (key.bit_length() + 7) // 8
    if len(signature) != size:
        return False
    found = pow(int.from_bytes(signature, "big"), 65537, key).to_bytes(size, "big")
    tail = PREFIX + hashlib.sha256(data).digest()
    return found == b"\x00\x01" + b"\xff" * (size - len(tail) - 3) + b"\x00" + tail


def fetch(url, limit):
    request = urllib.request.Request(url, headers={"User-Agent": "SplitTime", "Cache-Control": "no-cache"})
    try:
        with urllib.request.urlopen(request, timeout=20) as r:
            data = r.read(limit + 1)
    except (ssl.SSLError, urllib.error.URLError) as e:
        if os.name != "nt" or isinstance(e, urllib.error.HTTPError):
            raise
        # certificati mancanti in Python: si prova con quelli di Windows
        out = subprocess.run(["curl.exe", "-fsSL", "--max-time", "120", "--max-filesize", str(limit), "-A", "SplitTime", url],
                             stdin=subprocess.DEVNULL, capture_output=True, creationflags=0x08000000)
        if out.returncode:
            raise OSError("indirizzo non raggiungibile")
        data = out.stdout
    if len(data) > limit:
        raise ValueError("file troppo grande")
    return data


class Updates:
    """stato: '' (mai controllato), 'cerco', 'aggiornato', 'pronto', 'manuale' (serve reinstallare), 'assente' (senza internet)."""

    def __init__(self, data_dir, settings, busy):
        self.folder = os.path.join(data_dir, "aggiornamenti")
        self.settings, self.busy = settings, busy
        self.state, self.next, self.last = "", "", 0
        self.guard = threading.Lock()

    def waiting(self):
        """Versione già scaricata e pronta sul disco, più nuova di questa: vale anche se il controllo l'ha fatto un'apertura di prima."""
        best = ""
        for name in os.listdir(self.folder) if os.path.isdir(self.folder) else []:
            try:
                if os.path.isfile(os.path.join(self.folder, name, "pronto")) and self.trials().get(name, 0) < 2 \
                        and number(name) > number(best or VERSIONE):
                    best = name
            except ValueError:
                pass
        return best

    def info(self):
        if self.state != "cerco" and self.state != "pronto" and self.waiting():
            self.state, self.next = "pronto", self.waiting()
        return {"versione": VERSIONE, "stato": self.state, "nuova": self.next, "prova": self.settings().get("canale") == "prova", "novita": NOVITA}

    def trials(self, change=None):
        path = os.path.join(self.folder, "prove.json")
        try:
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
        except Exception:
            data = {}
        if change:
            data.update(change)
            os.makedirs(self.folder, exist_ok=True)
            with open(path + ".tmp", "w", encoding="utf-8") as f:
                json.dump(data, f)
            os.replace(path + ".tmp", path)
        return data

    def good(self):
        """La finestra si è aperta: questa versione funziona. Le altre, più vecchie, si tolgono."""
        mine = os.environ.get("SPLITTIME_VERSIONE_SCARICATA")
        if mine:
            self.trials({mine: 0})
        for name in os.listdir(self.folder) if os.path.isdir(self.folder) else []:
            try:
                old = number(name) < number(VERSIONE)
            except ValueError:
                old = name.endswith(".parte")
            if old:
                shutil.rmtree(os.path.join(self.folder, name), ignore_errors=True)

    def newest(self):
        """Il pacchetto più recente fra i canali che interessano: (informazioni, indirizzo) oppure None."""
        best = None
        reached = False
        for channel in ["tutti"] + (["prova"] if self.settings().get("canale") == "prova" else []):
            base = CHANNELS[channel]
            try:
                raw = fetch(base + "split-time.json", MAX_INFO)
                signature = fetch(base + "split-time.json.firma", 2000)
            except urllib.error.HTTPError:      # canale ancora vuoto
                reached = True
                continue
            reached = True
            if not signed(raw, signature):
                raise ValueError("firma non valida")
            info = json.loads(raw)
            if number(info["versione"]) > number(best[0]["versione"] if best else "0.0.0"):
                best = (info, base)
        if not reached:
            raise OSError("nessun canale")
        return best

    def check(self):
        with self.guard:
            self.state, self.last = "cerco", time.time()
            try:
                found = self.newest()
                if not found or number(found[0]["versione"]) <= number(VERSIONE) or self.trials().get(found[0]["versione"], 0) >= 2:
                    self.state = "aggiornato"
                elif int(found[0].get("base", 1)) > int(os.environ.get("SPLITTIME_BASE", "1")):
                    self.state, self.next = "manuale", found[0]["versione"]
                else:
                    self.prepare(*found)
                    self.state, self.next = "pronto", found[0]["versione"]
            except (OSError, ssl.SSLError):
                self.state = "assente"
            except Exception:
                self.state = "errore"
        return self.info()

    def prepare(self, info, base):
        """Scarica, controlla e mette al suo posto. Il segno «pronto» arriva per ultimo: a metà non parte mai."""
        target = os.path.join(self.folder, info["versione"])
        if os.path.exists(os.path.join(target, "pronto")):
            return
        data = fetch(base + f"split-time-{info['versione']}.zip", MAX_ZIP)
        if hashlib.sha256(data).hexdigest() != info["sha256"]:
            raise ValueError("pacchetto rovinato")
        part = target + ".parte"
        shutil.rmtree(part, ignore_errors=True)
        shutil.rmtree(target, ignore_errors=True)
        os.makedirs(part)
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            for name in z.namelist():
                if name.startswith(("/", "\\")) or ".." in name or ":" in name:
                    raise ValueError("pacchetto non valido")
            z.extractall(part)
        for name in ("server.py", "versione.py", "web/console.html"):
            if not os.path.isfile(os.path.join(part, name)):
                raise ValueError("pacchetto incompleto")
        with open(os.path.join(part, "pronto"), "w") as f:
            f.write(info["versione"])
        os.replace(part, target)

    def ready(self):
        return self.state == "pronto" or bool(self.waiting())

    def watch(self):
        """In sottofondo, mai con un'adunanza in corso. Appena aperto controlla la finestra stessa (vedi console.js)."""
        time.sleep(15)
        while True:
            if not self.busy() and not self.ready() and time.time() - self.last > (EVERY if self.state != "assente" else 900):
                self.check()
            time.sleep(60)
