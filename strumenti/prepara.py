"""Prepara un aggiornamento: pacchetto, informazioni e firma. Si fa sul Mac, dove c'è la chiave privata.

  python3 strumenti/prepara.py [--base N]"""
import hashlib
import json
import os
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "app")
OUT = os.environ.get("SPLITTIME_USCITA") or os.path.join(ROOT, "aggiornamento")
KEY = os.environ.get("SPLITTIME_CHIAVE") or os.path.expanduser("~/Chiave Split Time/chiave-privata.pem")
sys.path.insert(0, APP)
from aggiorna import signed      # noqa: E402
from versione import VERSIONE    # noqa: E402


def files():
    for folder, dirs, names in os.walk(APP):
        dirs[:] = sorted(d for d in dirs if d not in ("__pycache__", "dati"))
        for name in sorted(names):
            if not name.startswith(".") and not name.endswith(".pyc"):
                full = os.path.join(folder, name)
                yield full, os.path.relpath(full, APP).replace(os.sep, "/")


def main():
    base = int(sys.argv[sys.argv.index("--base") + 1]) if "--base" in sys.argv else 1
    os.makedirs(OUT, exist_ok=True)
    for old in os.listdir(OUT):
        if old.startswith("split-time"):
            os.remove(os.path.join(OUT, old))
    package = os.path.join(OUT, f"split-time-{VERSIONE}.zip")
    with zipfile.ZipFile(package, "w", zipfile.ZIP_DEFLATED) as z:
        for full, name in files():
            info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))      # data fissa: stessi file, stesso pacchetto
            info.compress_type = zipfile.ZIP_DEFLATED
            with open(full, "rb") as f:
                z.writestr(info, f.read())
    with open(package, "rb") as f:
        digest = hashlib.sha256(f.read()).hexdigest()
    info = os.path.join(OUT, "split-time.json")
    with open(info, "w", encoding="utf-8") as f:
        json.dump({"versione": VERSIONE, "sha256": digest, "base": base}, f)
    subprocess.run(["openssl", "dgst", "-sha256", "-sign", KEY, "-out", info + ".firma", info], check=True)
    with open(info, "rb") as a, open(info + ".firma", "rb") as b:
        if not signed(a.read(), b.read()):
            sys.exit("La firma non corrisponde alla chiave scritta nell'app.")
    print(f"Aggiornamento {VERSIONE} pronto e firmato.")


if __name__ == "__main__":
    main()
