"""Solo per le prove: scrive in un file le finestre della console e il loro nome di gruppo nella barra."""
import json
import sys

sys.path.insert(0, sys.argv[1])
import windows  # noqa: E402

with open(sys.argv[2], "w", encoding="utf-8") as f:
    json.dump([{"gruppo": windows.window_app_id(h)} for h in windows.console_windows()], f)
