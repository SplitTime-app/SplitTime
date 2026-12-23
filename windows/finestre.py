"""Solo per le prove: scrive in un file le finestre della console aperte, con posizione e schermo."""
import ctypes
import json
import sys
from ctypes import wintypes

sys.path.insert(0, sys.argv[1])
import schermo  # noqa: E402
import windows  # noqa: E402

class GUID(ctypes.Structure):
    _fields_ = [("a", ctypes.c_uint32), ("b", ctypes.c_uint16), ("c", ctypes.c_uint16), ("d", ctypes.c_ubyte * 8)]


class PKEY(ctypes.Structure):
    _fields_ = [("fmtid", GUID), ("pid", ctypes.c_uint32)]


class PROPVARIANT(ctypes.Structure):
    _fields_ = [("vt", ctypes.c_ushort), ("r1", ctypes.c_ushort), ("r2", ctypes.c_ushort), ("r3", ctypes.c_ushort), ("p", ctypes.c_void_p), ("x", ctypes.c_void_p)]


def guid(a, b, c, d):
    return GUID(a, b, c, (ctypes.c_ubyte * 8)(*d))


def group(hwnd):
    """Solo lettura: il nome di gruppo della barra che Edge ha dato alla finestra."""
    ctypes.windll.ole32.CoInitialize(None)
    store = ctypes.c_void_p()
    iid = guid(0x886d8eeb, 0x8cf2, 0x4446, [0x8d, 0x02, 0xcd, 0xba, 0x1d, 0xbd, 0xcf, 0x99])
    hr = ctypes.windll.shell32.SHGetPropertyStoreForWindow(wintypes.HWND(hwnd), ctypes.byref(iid), ctypes.byref(store))
    if hr or not store:
        return f"? apertura {hr & 0xFFFFFFFF:#x}"
    vt = ctypes.cast(ctypes.cast(store, ctypes.POINTER(ctypes.c_void_p))[0], ctypes.POINTER(ctypes.c_void_p))
    get = ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p, ctypes.POINTER(PKEY), ctypes.POINTER(PROPVARIANT))(vt[5])
    release = ctypes.WINFUNCTYPE(ctypes.c_ulong, ctypes.c_void_p)(vt[2])
    key = PKEY(guid(0x9F4C2855, 0x9F79, 0x4B39, [0xA8, 0xD0, 0xE1, 0xD4, 0x2D, 0xE1, 0xD5, 0xF3]), 5)
    value = PROPVARIANT()
    try:
        hr = get(store, ctypes.byref(key), ctypes.byref(value))
        if hr:
            return f"? lettura {hr & 0xFFFFFFFF:#x}"
        return ctypes.wstring_at(value.p) if value.vt == 31 and value.p else ""
    finally:
        release(store)


out = []
for hwnd in windows.console_windows():
    frame = wintypes.RECT()
    ctypes.windll.dwmapi.DwmGetWindowAttribute(hwnd, 9, ctypes.byref(frame), ctypes.sizeof(frame))
    work, _ = schermo._work_area(hwnd)
    out.append({"vista": [frame.left, frame.top, frame.right, frame.bottom], "schermo": list(work), "gruppo": group(hwnd)})
with open(sys.argv[2], "w", encoding="utf-8") as f:
    json.dump(out, f)
