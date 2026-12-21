"""SplitTime - quello che serve solo al programma installato su Windows."""
import json
import os
import subprocess
import urllib.request
import webbrowser

NAME = "SplitTime"


def message(text, error=False, ask=False):
    """Finestra di Windows. Con ask=True restituisce True se si preme Sì."""
    import ctypes
    flags = (0x24 if ask else 0x10 if error else 0x40) | 0x10000 | 0x40000      # in primo piano
    return ctypes.windll.user32.MessageBoxW(None, text, NAME, flags) == 6


def open_window(browser, port, data_dir, attempt=0):
    """La console in una finestra tutta sua, senza barra degli indirizzi. Senza Edge e Chrome, nel browser che c'è.
    Al secondo tentativo si usa un profilo nuovo, se quello di prima si è bloccato."""
    url = f"http://{'127.0.0.1' if attempt else 'localhost'}:{port}/"
    if browser:
        try:
            subprocess.Popen([browser, f"--app={url}", f"--user-data-dir={os.path.join(data_dir, 'finestra' + (str(attempt + 1) if attempt else ''))}", "--no-first-run",
                              "--no-default-browser-check", "--disable-sync", "--disable-features=Translate", "--start-maximized"],
                             stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            return
        except OSError:
            pass
    webbrowser.open(url)


def call(port, path, data):
    """Parla con la copia già aperta. Risponde {} se sulla porta non c'è SplitTime."""
    request = urllib.request.Request(f"http://127.0.0.1:{port}{path}", json.dumps(data).encode(), {"Content-Type": "application/json"})
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(request, timeout=4) as r:
            answer = json.load(r)
        return answer if isinstance(answer, dict) else {}
    except Exception:
        return {}


def account():
    """Chi sta usando il computer: serve se due account aprono il programma insieme."""
    return f"{os.environ.get('USERDOMAIN', '')}\\{os.environ.get('USERNAME', '')}".lower()


def stay_awake():
    """Finché il programma è aperto, il computer e lo schermo non vanno in sospensione."""
    import ctypes
    ctypes.windll.kernel32.SetThreadExecutionState(0x80000003)


# ---------- finestre ----------
# La finestra che si vede è di Edge. Per aprirsi sulla stessa icona della barra, l'icona di SplitTime porta
# il nome di gruppo che Edge dà da solo alle finestre --app: vedi AppUserModelID nell'installazione.


def console_windows():
    """Le finestre della console: titolo «SplitTime», di Edge o Chrome, non a tutto schermo (quelle sono il timer sul podio)."""
    import ctypes
    from ctypes import wintypes
    user32, found = ctypes.windll.user32, []

    class INFO(ctypes.Structure):
        _fields_ = [("size", wintypes.DWORD), ("area", wintypes.RECT), ("work", wintypes.RECT), ("flags", wintypes.DWORD)]

    @ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    def each(hwnd, _):
        if not user32.IsWindowVisible(hwnd) or user32.GetWindowTextLengthW(hwnd) != len(NAME):
            return True
        title, kind = ctypes.create_unicode_buffer(len(NAME) + 1), ctypes.create_unicode_buffer(64)
        user32.GetWindowTextW(hwnd, title, len(NAME) + 1)
        user32.GetClassNameW(hwnd, kind, 64)
        if title.value != NAME or not kind.value.startswith("Chrome_WidgetWin"):
            return True
        box, info = wintypes.RECT(), INFO()
        info.size = ctypes.sizeof(INFO)
        user32.GetWindowRect(hwnd, ctypes.byref(box))
        if user32.GetMonitorInfoW(user32.MonitorFromWindow(hwnd, 2), ctypes.byref(info)):
            a = info.area
            if (box.left, box.top, box.right, box.bottom) == (a.left, a.top, a.right, a.bottom) and not user32.IsIconic(hwnd):
                return True      # a tutto schermo: è un timer sul podio
        found.append(hwnd)
        return True
    user32.EnumWindows(each, 0)
    return found


def bring_front():
    """Riporta davanti la finestra già aperta. Lo fa la copia appena aperta col doppio clic: Windows glielo permette."""
    import ctypes
    user32 = ctypes.windll.user32
    found = console_windows()
    for hwnd in found[:1]:
        if user32.IsIconic(hwnd):
            user32.ShowWindow(hwnd, 9)
        user32.SetForegroundWindow(hwnd)
    return bool(found)
