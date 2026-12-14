"""Antigravity lifecycle hook adapter for Serena.

Implements:
- SessionStart: detects code workspaces (.serena/project.yml or .git) and
  injects a systemMessage prompting the agent to activate the project in
  agent-config_serena and read its initial instructions.
- PostToolUse: tracks consecutive non-Serena file/shell calls per conversation
  and resets the counter whenever a Serena MCP tool is used. Always returns {}
  so tool permissions and outputs are never altered.
- PreInvocation: when the consecutive non-Serena counter reaches the threshold,
  injects a systemMessage reminding the agent to prefer Serena symbolic tools
  and resets the counter.
"""

from __future__ import annotations

import datetime
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import time
import traceback

for _stream in (sys.stdin, sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8")
    except Exception:
        pass

DEFAULT_REMIND_THRESHOLD = 3
STATE_TTL_SECONDS = 24 * 60 * 60
TRACKED_NON_SERENA_TOOLS = {
    "read_file",
    "run_command",
    "grep_search",
    "find_by_name",
}


def _get_threshold() -> int:
    raw = os.environ.get("SERENA_HOOK_REMIND_THRESHOLD", "")
    try:
        value = int(raw)
        return max(1, value)
    except ValueError:
        return DEFAULT_REMIND_THRESHOLD


def _get_state_dir() -> Path:
    base = os.environ.get("PLUGIN_DATA")
    if base:
        path = Path(base) / "serena-hooks-state"
    else:
        path = Path(tempfile.gettempdir()) / "serena-antigravity-hooks"
    path.mkdir(parents=True, exist_ok=True)
    return path


def _safe_id(conversation_id: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_.-]+", "_", conversation_id or "default").lstrip(".")
    return cleaned[:96] or "default"


def _resolve_project_dir(payload: dict) -> str:
    cwd = payload.get("cwd")
    if isinstance(cwd, str) and cwd.strip():
        return cwd.strip()
    workspaces = payload.get("workspacePaths")
    if isinstance(workspaces, list):
        for entry in workspaces:
            if isinstance(entry, str) and entry.strip():
                return entry.strip()
    return ""


def _is_code_project(project_dir: str) -> bool:
    if not project_dir:
        return False
    root = Path(project_dir)
    if not root.exists():
        return False
    return (root / ".serena" / "project.yml").exists() or (root / ".git").exists()


def _cleanup_stale_states(state_dir: Path) -> None:
    now = time.time()
    for file in state_dir.glob("*.json"):
        try:
            if now - file.stat().st_mtime > STATE_TTL_SECONDS:
                file.unlink(missing_ok=True)
        except OSError:
            pass


def _load_state(state_file: Path) -> dict:
    if not state_file.exists():
        return {"nonSerenaCount": 0, "serenaUsed": False}
    try:
        data = json.loads(state_file.read_text(encoding="utf-8"))
        if isinstance(data, dict):
            return {
                "nonSerenaCount": int(data.get("nonSerenaCount", 0)),
                "serenaUsed": bool(data.get("serenaUsed", False)),
            }
    except Exception:
        pass
    return {"nonSerenaCount": 0, "serenaUsed": False}


def _save_state(state_file: Path, state: dict) -> None:
    data = json.dumps(state)
    tmp = state_file.with_name(f"{state_file.name}.{os.getpid()}.tmp")
    try:
        tmp.write_text(data, encoding="utf-8")
        tmp.replace(state_file)
    except PermissionError:
        state_file.write_text(data, encoding="utf-8")
    finally:
        try:
            tmp.unlink(missing_ok=True)
        except OSError:
            pass


def _inject_system_message(message: str) -> dict:
    return {
        "injectSteps": [
            {
                "systemMessage": {
                    "systemMessage": message,
                }
            }
        ]
    }


def _extract_tool_target_path(tool_name: str, args: object) -> str | None:
    if not isinstance(args, dict):
        return None
    if tool_name == "read_file":
        keys = ("Path", "path", "file_path", "filePath")
    elif tool_name == "grep_search":
        keys = ("SearchPath", "searchPath", "Path", "path")
    elif tool_name == "find_by_name":
        keys = ("SearchDirectory", "searchDirectory", "Path", "path")
    else:
        return None
    for key in keys:
        val = args.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()
    return None


def _is_within_project(target_path: str, project_dir: str) -> bool:
    try:
        root_norm = os.path.normcase(os.path.realpath(project_dir))
        candidate = (
            target_path
            if os.path.isabs(target_path)
            else os.path.join(project_dir, target_path)
        )
        target_norm = os.path.normcase(os.path.realpath(candidate))
        return os.path.commonpath([root_norm, target_norm]) == root_norm
    except (OSError, ValueError):
        return False


def _is_serena_tool_call(tool_call: dict) -> bool:
    name = str(tool_call.get("name") or "")
    if "serena" in name.lower():
        return True
    if name == "call_mcp_tool":
        args = tool_call.get("args")
        if isinstance(args, dict):
            server_name = str(args.get("ServerName") or args.get("serverName") or "")
            if "serena" in server_name.lower():
                return True
    return False


def handle_event(payload: dict) -> dict:
    event = str(payload.get("hookEventName") or "")
    project_dir = _resolve_project_dir(payload)

    if not _is_code_project(project_dir):
        return {}

    state_dir = _get_state_dir()
    conv_id = str(payload.get("conversationId") or "default")
    state_file = state_dir / f"{_safe_id(conv_id)}.json"

    if event == "SessionStart":
        _cleanup_stale_states(state_dir)
        _save_state(state_file, {"nonSerenaCount": 0, "serenaUsed": False})
        msg = (
            f"Serena project detected at `{project_dir}`. "
            "Before exploring or editing code, call `agent-config_serena` "
            f"(`activate_project` with `project` set to `{project_dir}`, and "
            "`initial_instructions` if not yet read), then prefer Serena's "
            "symbolic tools over reading whole files."
        )
        return _inject_system_message(msg)

    if event == "PostToolUse":
        tool_call = payload.get("toolCall")
        if not isinstance(tool_call, dict):
            return {}
        state = _load_state(state_file)
        if _is_serena_tool_call(tool_call):
            state["nonSerenaCount"] = 0
            state["serenaUsed"] = True
            _save_state(state_file, state)
        else:
            tool_name = str(tool_call.get("name") or "")
            if tool_name in TRACKED_NON_SERENA_TOOLS:
                target_path = _extract_tool_target_path(tool_name, tool_call.get("args"))
                if target_path is None or _is_within_project(target_path, project_dir):
                    state["nonSerenaCount"] = int(state.get("nonSerenaCount", 0)) + 1
                    _save_state(state_file, state)
        return {}

    if event == "PreInvocation":
        state = _load_state(state_file)
        threshold = _get_threshold()
        if int(state.get("nonSerenaCount", 0)) >= threshold:
            state["nonSerenaCount"] = 0
            _save_state(state_file, state)
            msg = (
                "Serena reminder: Multiple non-Serena file/shell calls were made "
                f"in `{project_dir}`. Prefer `agent-config_serena` symbolic tools "
                "(`get_symbols_overview`, `find_symbol`, `find_referencing_symbols`, "
                "`search_for_pattern`, `replace_symbol_body`) for code navigation and edits."
            )
            return _inject_system_message(msg)
        return {}

    return {}


def main() -> None:
    try:
        raw = sys.stdin.read().strip()
        payload = json.loads(raw) if raw else {}
        if not isinstance(payload, dict):
            payload = {}
        result = handle_event(payload)
        sys.stdout.write(json.dumps(result, ensure_ascii=False))
    except Exception:
        try:
            err_dir = _get_state_dir() / "hook-errors"
            err_dir.mkdir(parents=True, exist_ok=True)
            stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
            (err_dir / f"serena-agy-{stamp}.log").write_text(
                traceback.format_exc(), encoding="utf-8"
            )
        except Exception:
            pass
        sys.stdout.write("{}")


if __name__ == "__main__":
    main()
