"""Solo per le prove: scrive in un file le finestre della console aperte, con posizione e schermo."""
import ctypes
import json
import sys
from ctypes import wintypes

sys.path.insert(0, sys.argv[1])
import schermo  # noqa: E402
import windows  # noqa: E402

out = []
for hwnd in windows.console_windows():
    frame = wintypes.RECT()
    ctypes.windll.dwmapi.DwmGetWindowAttribute(hwnd, 9, ctypes.byref(frame), ctypes.sizeof(frame))
    work, _ = schermo._work_area(hwnd)
    out.append({"vista": [frame.left, frame.top, frame.right, frame.bottom], "schermo": list(work)})
with open(sys.argv[2], "w", encoding="utf-8") as f:
    json.dump(out, f)
