"""SplitTime - avvio. È l'unica parte che non si aggiorna da sola: sceglie la versione più recente che funziona e la fa partire.

Una versione scaricata che non parte per due volte viene messa da parte e si torna a quella di prima."""
import json
import os
import runpy
import sys
import traceback

BASE = 1      # cambia solo quando serve reinstallare il programma a mano
HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.environ.get("SPLITTIME_DATI") or os.path.join(os.environ.get("LOCALAPPDATA") or HERE, "SplitTime")
UPDATES = os.path.join(DATA, "aggiornamenti")
TRIALS = os.path.join(UPDATES, "prove.json")
LOG = os.path.join(DATA, "avvio.txt")


def number(version):
    return tuple(int(x) for x in version.split("."))


def read_trials():
    try:
        with open(TRIALS, encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def write_trials(data):
    os.makedirs(UPDATES, exist_ok=True)
    with open(TRIALS + ".tmp", "w", encoding="utf-8") as f:
        json.dump(data, f)
    os.replace(TRIALS + ".tmp", TRIALS)


def own_version():
    space = {}
    with open(os.path.join(HERE, "app", "versione.py"), encoding="utf-8") as f:
        exec(f.read(), space)
    return space["VERSIONE"]


def choose():
    """(versione, cartella) da far partire."""
    best = (own_version(), os.path.join(HERE, "app"))
    trials = read_trials()
    for name in os.listdir(UPDATES) if os.path.isdir(UPDATES) else []:
        folder = os.path.join(UPDATES, name)
        try:
            if os.path.isfile(os.path.join(folder, "pronto")) and trials.get(name, 0) < 2 and number(name) > number(best[0]):
                best = (name, folder)
        except ValueError:
            pass
    return best


def log(text):
    try:
        big = os.path.exists(LOG) and os.path.getsize(LOG) > 200000
        with open(LOG, "w" if big else "a", encoding="utf-8") as f:
            f.write(text + "\n")
    except OSError:
        pass


def main():
    os.makedirs(DATA, exist_ok=True)
    os.environ.update(SPLITTIME_INSTALLATO="1", SPLITTIME_DATI=DATA, SPLITTIME_BASE=str(BASE), SPLITTIME_AVVIO=os.path.abspath(__file__))
    while True:
        version, folder = choose()
        downloaded = folder.startswith(UPDATES)
        if downloaded:      # il programma la segna come buona appena la finestra si apre davvero
            trials = read_trials()
            trials[version] = trials.get(version, 0) + 1
            write_trials(trials)
        before = list(sys.path)
        sys.path.insert(0, folder)
        os.environ["SPLITTIME_VERSIONE_SCARICATA"] = version if downloaded else ""
        try:
            return runpy.run_path(os.path.join(folder, "server.py"), run_name="__main__")
        except Exception:
            log(f"La versione {version} non è partita.\n{traceback.format_exc()}")
            if not downloaded:
                raise
            trials = read_trials()
            trials[version] = 2
            write_trials(trials)
            sys.path[:] = before
            for name in ("qr", "windows", "versione", "aggiorna"):      # i pezzi della versione scartata
                sys.modules.pop(name, None)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        if os.name != "nt":
            raise
        import ctypes
        ctypes.windll.user32.MessageBoxW(None, f"SplitTime non è riuscito a partire.\n\n{e}\n\nI dettagli sono nel file:\n{LOG}", "SplitTime", 0x50010)
