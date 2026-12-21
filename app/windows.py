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


# ---------- finestre e barra delle applicazioni ----------
# La finestra che si vede è di Edge (o Chrome): per Windows è un altro programma e prende un'icona sua nella barra.
# Le si dà lo stesso «nome di gruppo» dell'icona di SplitTime, così si apre sopra quella che si è cliccata.
APP_ID = "SplitTime.App"      # uguale a AppUserModelID nell'installazione
_FMT = "{9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3}"      # System.AppUserModel.*
_STORE = "{886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99}"    # IPropertyStore


_TYPES = []


def _types():
    """Le strutture di Windows, create una volta sola: le funzioni le confrontano per tipo."""
    if not _TYPES:
        _TYPES.extend(_make_types())
    return _TYPES


def _make_types():
    import ctypes

    class GUID(ctypes.Structure):
        _fields_ = [("a", ctypes.c_ulong), ("b", ctypes.c_ushort), ("c", ctypes.c_ushort), ("d", ctypes.c_ubyte * 8)]

    class KEY(ctypes.Structure):
        _fields_ = [("fmtid", GUID), ("pid", ctypes.c_ulong)]

    class VALUE(ctypes.Structure):
        _fields_ = [("vt", ctypes.c_ushort), ("r1", ctypes.c_ushort), ("r2", ctypes.c_ushort), ("r3", ctypes.c_ushort),
                    ("p", ctypes.c_void_p), ("p2", ctypes.c_void_p)]

    def guid(text):
        g = GUID()
        ctypes.windll.ole32.CLSIDFromString(ctypes.c_wchar_p(text), ctypes.byref(g))
        return g
    return ctypes, GUID, KEY, VALUE, guid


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


def _store(hwnd):
    ctypes, GUID, KEY, VALUE, guid = _types()
    shell32 = ctypes.windll.shell32
    shell32.SHGetPropertyStoreForWindow.argtypes = [ctypes.c_void_p, ctypes.POINTER(GUID), ctypes.POINTER(ctypes.c_void_p)]
    store = ctypes.c_void_p()
    if shell32.SHGetPropertyStoreForWindow(hwnd, ctypes.byref(guid(_STORE)), ctypes.byref(store)) or not store:
        return None
    table = ctypes.cast(store, ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p))).contents
    call = lambda i, *args: ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p, *args)(table[i])
    return store, {"get": call(5, ctypes.POINTER(KEY), ctypes.POINTER(VALUE)), "set": call(6, ctypes.POINTER(KEY), ctypes.POINTER(VALUE)),
                   "commit": call(7), "release": call(2)}


def window_app_id(hwnd):
    """Il nome di gruppo che la finestra ha adesso ('' se nessuno)."""
    ctypes, GUID, KEY, VALUE, guid = _types()
    found = _store(hwnd)
    if not found:
        return ""
    store, f = found
    value = VALUE()
    try:
        if f["get"](store, ctypes.byref(KEY(guid(_FMT), 5)), ctypes.byref(value)) == 0 and value.vt == 31 and value.p:
            return ctypes.wstring_at(value.p)
        return ""
    finally:
        ctypes.windll.ole32.PropVariantClear(ctypes.byref(value))
        f["release"](store)


def group_window(hwnd, command, icon):
    """Mette la finestra nel gruppo di SplitTime; se la si fissa alla barra, riapre SplitTime e non Edge."""
    ctypes, GUID, KEY, VALUE, guid = _types()
    found = _store(hwnd)
    if not found:
        group_window.codes = ["niente"]
        return False
    store, f = found
    keep = []
    try:
        # prima come riaprirlo, poi il nome del gruppo: Windows legge le altre voci solo se il nome c'è
        codes = []
        for pid, text in ((2, command), (4, NAME), (3, icon + ",0"), (5, APP_ID)):
            keep.append(ctypes.create_unicode_buffer(text))
            value = VALUE(vt=31, p=ctypes.cast(keep[-1], ctypes.c_void_p))
            codes.append(f["set"](store, ctypes.byref(KEY(guid(_FMT), pid)), ctypes.byref(value)))
        codes.append(f["commit"](store))
        group_window.codes = codes
        return not any(codes)
    finally:
        f["release"](store)


def keep_grouped(command, icon):
    """Sempre acceso: ogni finestra nuova della console va nel gruppo di SplitTime."""
    import time
    while True:
        try:
            for hwnd in console_windows():
                if window_app_id(hwnd) != APP_ID:      # anche se Edge rimette il suo
                    group_window(hwnd, command, icon)
        except Exception:
            pass
        time.sleep(1.5)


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
