"""Split Time - quello che serve solo al programma installato su Windows."""
import json
import os
import subprocess
import urllib.request
import webbrowser

NAME = "Split Time"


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
    """Parla con la copia già aperta. Risponde {} se sulla porta non c'è Split Time."""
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
