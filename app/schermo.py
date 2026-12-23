"""Sistema lo schermo: mette Zoom, JW Library e SplitTime al loro posto sullo schermo del computer.
Solo Windows. Lo schermo del podio non si tocca: si usa lo schermo dove sta la finestra di SplitTime."""
import ctypes
import os
import subprocess
import time
from ctypes import wintypes

# Posto di ogni programma, in frazioni dello schermo: (sinistra, alto, larghezza, altezza)
HALF_LEFT, TOP_RIGHT, BOTTOM_RIGHT = (0, 0, .5, 1), (.5, 0, .5, .5), (.5, .5, .5, .5)
LAYOUTS = {
    "jw": {"jw": HALF_LEFT, "zoom": TOP_RIGHT, "splittime": BOTTOM_RIGHT},
    "zoom": {"zoom": HALF_LEFT, "jw": TOP_RIGHT, "splittime": BOTTOM_RIGHT},
    "colonne": {"zoom": (0, 0, 1 / 3, 1), "jw": (1 / 3, 0, 1 / 3, 1), "splittime": (2 / 3, 0, 1 / 3, 1)},
    "splittime": {"splittime": HALF_LEFT, "zoom": TOP_RIGHT, "jw": BOTTOM_RIGHT},
}
DEFAULT = "jw"

user32 = ctypes.windll.user32 if os.name == "nt" else None


class INFO(ctypes.Structure):
    _fields_ = [("size", wintypes.DWORD), ("area", wintypes.RECT), ("work", wintypes.RECT), ("flags", wintypes.DWORD)]


def _rect(r):
    return (r.left, r.top, r.right, r.bottom)


def _exe(hwnd):
    """Nome del programma che possiede la finestra, in minuscolo."""
    pid = wintypes.DWORD()
    user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    k32 = ctypes.windll.kernel32
    h = k32.OpenProcess(0x1000, False, pid.value)      # solo lettura del nome
    if not h:
        return ""
    try:
        buf, size = ctypes.create_unicode_buffer(600), wintypes.DWORD(600)
        return os.path.basename(buf.value).lower() if k32.QueryFullProcessImageNameW(h, 0, buf, ctypes.byref(size)) else ""
    finally:
        k32.CloseHandle(h)


def _cloaked(hwnd):
    """Le app dello Store sospese restano «visibili» ma nascoste da Windows."""
    v = ctypes.c_int(0)
    ctypes.windll.dwmapi.DwmGetWindowAttribute(hwnd, 14, ctypes.byref(v), ctypes.sizeof(v))
    return bool(v.value)


def _windows():
    """Finestre principali visibili: (hwnd, programma, classe, titolo, area)."""
    out = []

    @ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    def each(hwnd, _):
        if not user32.IsWindowVisible(hwnd) or user32.GetWindow(hwnd, 4) or user32.GetWindowLongW(hwnd, -20) & 0x80 or _cloaked(hwnd):
            return True
        n = user32.GetWindowTextLengthW(hwnd)
        if not n:
            return True
        title, kind, box = ctypes.create_unicode_buffer(n + 1), ctypes.create_unicode_buffer(128), wintypes.RECT()
        user32.GetWindowTextW(hwnd, title, n + 1)
        user32.GetClassNameW(hwnd, kind, 128)
        user32.GetWindowRect(hwnd, ctypes.byref(box))
        out.append((hwnd, _exe(hwnd), kind.value, title.value, (box.right - box.left) * (box.bottom - box.top)))
        return True
    user32.EnumWindows(each, 0)
    return out


# Zoom: la finestra della riunione ha una classe sua; la pagina iniziale e le barrette mobili non si toccano.
ZOOM_MEETING = ("ZPContentViewWndClass", "ConfMultiTabContentWndClass")
ZOOM_HOME = ("ZPPTMainFrmWndClassEx",)
ZOOM_WORDS = ("riunione", "meeting", "webinar")


def _zoom_meeting(all_):
    zoom = [w for w in all_ if w[1] == "zoom.exe" and w[2] not in ZOOM_HOME and not w[2].startswith("ZPFloat")]
    best = [w for w in zoom if w[2] in ZOOM_MEETING] or [w for w in zoom if any(k in w[3].lower() for k in ZOOM_WORDS) and w[4] > 400 * 300]
    best.sort(key=lambda w: -w[4])
    return best[0][0] if best else None


def find(splittime_windows):
    """La finestra di ogni programma, se è aperto. Per Zoom conta solo la riunione: zoom_open dice se Zoom è acceso."""
    all_ = _windows()
    jw = [w for w in all_ if "jw library" in w[3].lower() and w[1] != "msedge.exe"]
    jw.sort(key=lambda w: -w[4])
    return {"zoom": _zoom_meeting(all_), "jw": jw[0][0] if jw else None,
            "splittime": splittime_windows[0] if splittime_windows else None,
            "zoom_open": any(w[1] == "zoom.exe" for w in all_)}


def meeting(splittime_windows):
    """Solo per sapere se la riunione di Zoom c'è già, senza spostare niente."""
    return bool(find(splittime_windows)["zoom"])


# ---------- apertura ----------
def _zoom_path():
    for base in (os.environ.get("APPDATA"), os.environ.get("ProgramFiles"), os.environ.get("ProgramFiles(x86)")):
        p = base and os.path.join(base, "Zoom", "bin", "Zoom.exe")
        if p and os.path.isfile(p):
            return p
    return None


_jw_id = None


def _jw_app():
    """JW Library viene dallo Store: si apre con il suo nome di app, chiesto una volta a Windows."""
    global _jw_id
    if _jw_id is None:
        try:
            r = subprocess.run(["powershell", "-NoProfile", "-Command",
                                "(Get-StartApps | Where-Object Name -like 'JW Library*' | Select-Object -First 1).AppID"],
                               capture_output=True, text=True, timeout=20, creationflags=0x08000000)
            _jw_id = r.stdout.strip()
        except Exception:
            _jw_id = ""
    return _jw_id


def launch(name):
    """Apre il programma. False se non è installato."""
    try:
        if name == "zoom":
            p = _zoom_path()
            if not p:
                return False
            subprocess.Popen([p], close_fds=True, creationflags=0x08000000)
            return True
        if name == "jw":
            app = _jw_app()
            if not app:
                return False
            subprocess.Popen(["explorer.exe", "shell:AppsFolder\\" + app], close_fds=True)
            return True
    except OSError:
        return False
    return False


# ---------- posizione ----------
def _work_area(hwnd):
    info = INFO()
    info.size = ctypes.sizeof(INFO)
    mon = user32.MonitorFromWindow(hwnd, 2) if hwnd else user32.MonitorFromPoint(wintypes.POINT(0, 0), 1)
    user32.GetMonitorInfoW(mon, ctypes.byref(info))
    return _rect(info.work), _rect(info.area)


def _fullscreen(hwnd, area):
    box = wintypes.RECT()
    user32.GetWindowRect(hwnd, ctypes.byref(box))
    return _rect(box) == area and not user32.IsIconic(hwnd)


def place(hwnd, x, y, w, h):
    """Mette la finestra lì, con i bordi che si vedono allineati (Windows aggiunge bordi invisibili)."""
    if user32.IsIconic(hwnd) or user32.IsZoomed(hwnd):
        user32.ShowWindow(hwnd, 9)
    user32.SetWindowPos(hwnd, 0, x, y, w, h, 0x14)
    box, frame = wintypes.RECT(), wintypes.RECT()
    user32.GetWindowRect(hwnd, ctypes.byref(box))
    if ctypes.windll.dwmapi.DwmGetWindowAttribute(hwnd, 9, ctypes.byref(frame), ctypes.sizeof(frame)) == 0:
        dl, dt, dr, db = frame.left - box.left, frame.top - box.top, box.right - frame.right, box.bottom - frame.bottom
        if any((dl, dt, dr, db)):
            user32.SetWindowPos(hwnd, 0, x - dl, y - dt, w + dl + dr, h + dt + db, 0x14)


def arrange(splittime_windows, layout=DEFAULT, open_missing=True, wait=25):
    """Sistema lo schermo. Per ogni programma dice com'è andata:
    ok, chiuso (non aperto perché spento), manca (non installato), lento (aperto ma non ancora pronto),
    riunione (Zoom aperto ma senza riunione), intero (Zoom a schermo intero)."""
    try:
        user32.SetThreadDpiAwarenessContext(ctypes.c_void_p(-4))      # coordinate vere anche con lo zoom di Windows
    except Exception:
        pass
    spots = LAYOUTS.get(layout) or LAYOUTS[DEFAULT]
    found = find(splittime_windows)
    state = {}
    if found["zoom_open"] and not found["zoom"] and "zoom" in spots:
        state["zoom"] = "riunione"      # Zoom c'è, ma non sei in riunione: la pagina iniziale non si sposta
    if open_missing:
        for name in ("zoom", "jw"):
            if not found[name] and name not in state and name in spots:
                state[name] = "lento" if launch(name) else "manca"
        end = time.time() + wait
        while any(v == "lento" for v in state.values()) and time.time() < end:
            time.sleep(.5)
            found = find(splittime_windows)
            for name, v in state.items():
                if v == "lento" and found[name]:
                    state[name] = "ok"
                elif v == "lento" and name == "zoom" and found["zoom_open"]:
                    state[name] = "riunione"      # aperto sulla pagina iniziale: nella riunione entra chi usa il computer
        if any(v == "ok" for v in state.values()):
            time.sleep(1.5)      # la finestra appena aperta si sistema da sola: poi la spostiamo noi
            found = find(splittime_windows)
    (left, top, right, bottom), area = _work_area(found["splittime"])
    W, H = right - left, bottom - top
    for name, (fx, fy, fw, fh) in spots.items():
        hwnd = found[name]
        if not hwnd:
            state.setdefault(name, "chiuso")
            continue
        state.pop(name, None)
        if name == "zoom" and _fullscreen(hwnd, area):
            state[name] = "intero"
            continue
        x, y = left + round(fx * W), top + round(fy * H)
        place(hwnd, x, y, left + round((fx + fw) * W) - x, top + round((fy + fh) * H) - y)
        state[name] = "ok"
    return state
