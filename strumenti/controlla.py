"""Controlla che il pacchetto pubblicato sia firmato e identico ai file dell'app. Lo esegue GitHub prima di pubblicare."""
import hashlib
import json
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "app"))
sys.path.insert(0, os.path.join(ROOT, "strumenti"))
from aggiorna import signed      # noqa: E402
from prepara import files        # noqa: E402
from versione import VERSIONE    # noqa: E402

out = os.path.join(ROOT, "aggiornamento")
raw = open(os.path.join(out, "split-time.json"), "rb").read()
assert signed(raw, open(os.path.join(out, "split-time.json.firma"), "rb").read()), "firma non valida"
info = json.loads(raw)
assert info["versione"] == VERSIONE, "il pacchetto è di un'altra versione: eseguire strumenti/prepara.py"
package = os.path.join(out, f"split-time-{VERSIONE}.zip")
assert hashlib.sha256(open(package, "rb").read()).hexdigest() == info["sha256"], "pacchetto rovinato"
with zipfile.ZipFile(package) as z:
    here = {name: open(full, "rb").read() for full, name in files()}
    assert {n: z.read(n) for n in z.namelist()} == here, "il pacchetto non corrisponde ai file: eseguire strumenti/prepara.py"
print(VERSIONE)
