"""Run the installed Serena hook with UTF-8 I/O and persistent error details."""
import datetime
import os
from pathlib import Path
import sys
import traceback

for stream in (sys.stdin, sys.stdout, sys.stderr):
    stream.reconfigure(encoding="utf-8")

try:
    from serena.hooks import hook_commands
    hook_commands()
except Exception:
    detail = traceback.format_exc()
    # Do not record stdin, tool arguments, or environment variables.
    try:
        folder = Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex") / "hook-errors"
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / ("serena-" + datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f") + ".log")
        path.write_text(detail, encoding="utf-8")
        print(f"Serena hook error details: {path}", file=sys.stderr)
    except Exception:
        pass
    print(detail, file=sys.stderr)
    sys.exit(1)
