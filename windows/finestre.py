"""Solo per le prove: scrive in un file quante finestre della console sono aperte."""
import json
import sys

sys.path.insert(0, sys.argv[1])
import windows  # noqa: E402

with open(sys.argv[2], "w", encoding="utf-8") as f:
    json.dump([{} for _ in windows.console_windows()], f)
