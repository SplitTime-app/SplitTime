"""Solo per le prove: scrive in un file le finestre della console e il loro nome di gruppo nella barra."""
import ctypes
import json
import sys
from ctypes import wintypes

sys.path.insert(0, sys.argv[1])
import windows  # noqa: E402

every = []


@ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
def each(hwnd, _):
    if ctypes.windll.user32.IsWindowVisible(hwnd):
        t, k, r = ctypes.create_unicode_buffer(200), ctypes.create_unicode_buffer(64), wintypes.RECT()
        ctypes.windll.user32.GetWindowTextW(hwnd, t, 200)
        ctypes.windll.user32.GetClassNameW(hwnd, k, 64)
        ctypes.windll.user32.GetWindowRect(hwnd, ctypes.byref(r))
        if t.value:
            every.append([t.value, k.value, r.left, r.top, r.right, r.bottom])
    return True


import traceback  # noqa: E402

try:
    ctypes.windll.user32.EnumWindows(each, 0)
except Exception:
    every.append(traceback.format_exc())
with open(sys.argv[2] + ".tutte", "w", encoding="utf-8") as f:
    json.dump(every, f)
try:
    found = []
    for h in windows.console_windows():
        before = windows.window_app_id(h)
        if not before:
            ok = windows.group_window(h, "x", "y")
            found.append({"prima": before, "prova": ok, "codici": [c if isinstance(c, str) else c & 0xFFFFFFFF for c in windows.group_window.codes], "dopo": windows.window_app_id(h)})
        found.append({"gruppo": before})
except Exception:
    found = [{"errore": traceback.format_exc()}]
with open(sys.argv[2], "w", encoding="utf-8") as f:
    json.dump(found, f)
