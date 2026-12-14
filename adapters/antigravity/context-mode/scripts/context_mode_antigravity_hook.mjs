import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pluginRoot = path.resolve(__dirname, "..");
const hookScript = path.join(pluginRoot, "vendor", "context-mode", "hook.mjs");

const HOOK_TIMEOUT_MS = 4000;
const WORKSPACE_REFRESH_MS = 30_000;
const PROMPT_STATE_TTL_MS = 24 * 60 * 60 * 1000;
const ANTIGRAVITY_MCP_SERVER = "context-mode_context-mode";
const EXEMPT_MEDIA_EXTS = new Set([
  ".mp4",
  ".webm",
  ".mov",
  ".mkv",
  ".avi",
  ".mp3",
  ".wav",
  ".m4a",
  ".ogg",
  ".flac",
  ".aac",
]);
// Use the upstream "qwen" hook profile because Antigravity pre-truncates
// PostToolUse payload.result at 10,240 bytes (spilling full output to
// .system_generated/steps/<N>/output.txt). Although upstream PostToolUse
// replacement triggers above 4,096 bytes (OUTPUT_CAP is 16,384 bytes for
// PreToolUse read_file), delegating to --agent gemini would both index
// incomplete middle-truncated previews above 10 KB and skip PreToolUse shell
// redirection. The qwen profile enforces PreToolUse redirection for shell,
// read_file, and web_fetch before execution while journaling PostToolUse results.
const UPSTREAM_HOOK_AGENT = "qwen";

function getStateDir() {
  const base = process.env.PLUGIN_DATA || path.join(os.tmpdir(), "context-mode-antigravity");
  fs.mkdirSync(base, { recursive: true });
  return base;
}

function logError(err) {
  try {
    const errDir = path.join(getStateDir(), "hook-errors");
    fs.mkdirSync(errDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const text = err instanceof Error ? err.stack || err.message : String(err);
    fs.writeFileSync(path.join(errDir, `ctx-agy-${stamp}.log`), text + "\n", "utf8");
  } catch {
    // Never break the host agent loop on logging failure.
  }
}

function resolveProjectDir(payload) {
  if (typeof payload.cwd === "string" && payload.cwd.trim()) {
    return payload.cwd.trim();
  }
  if (Array.isArray(payload.workspacePaths)) {
    for (const entry of payload.workspacePaths) {
      if (typeof entry === "string" && entry.trim()) {
        return entry.trim();
      }
    }
  }
  return "";
}

function isDir(p) {
  if (!p) return false;
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function safeId(id) {
  const cleaned = String(id || "default")
    .replace(/[^A-Za-z0-9_.-]+/g, "_")
    .replace(/^\.+/, "");
  return cleaned.slice(0, 96) || "default";
}

function writeFileAtomic(target, data) {
  const dir = path.dirname(target);
  const tmp = path.join(dir, `${path.basename(target)}.${process.pid}.${Date.now()}.tmp`);
  try {
    fs.writeFileSync(tmp, data, "utf8");
    try {
      fs.renameSync(tmp, target);
      return;
    } catch (renameErr) {
      if (renameErr && ["EPERM", "EACCES", "EBUSY"].includes(renameErr.code)) {
        fs.writeFileSync(target, data, "utf8");
      } else {
        throw renameErr;
      }
    }
  } finally {
    try {
      fs.unlinkSync(tmp);
    } catch {
      // Ignore temp cleanup failure.
    }
  }
}

function getPromptStateDir() {
  const dir = path.join(getStateDir(), "prompt-state");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function cleanupStalePromptStates() {
  try {
    const dir = getPromptStateDir();
    const now = Date.now();
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith(".json")) continue;
      const full = path.join(dir, name);
      try {
        if (now - fs.statSync(full).mtimeMs > PROMPT_STATE_TTL_MS) {
          fs.unlinkSync(full);
        }
      } catch {
        // Ignore stale file cleanup failure.
      }
    }
  } catch {
    // Never break hooks on cleanup failure.
  }
}

function hashPrompt(trimmedPrompt) {
  return crypto.createHash("sha256").update(trimmedPrompt, "utf8").digest("hex");
}

function readLastPromptHash(conversationId) {
  if (!conversationId) return null;
  try {
    const target = path.join(getPromptStateDir(), `${safeId(conversationId)}.json`);
    const parsed = JSON.parse(fs.readFileSync(target, "utf8"));
    return typeof parsed?.hash === "string" ? parsed.hash : null;
  } catch {
    return null;
  }
}

function writeLastPromptHash(conversationId, hash) {
  if (!conversationId || !hash) return;
  try {
    const target = path.join(getPromptStateDir(), `${safeId(conversationId)}.json`);
    writeFileAtomic(target, JSON.stringify({ hash, updatedAt: Date.now() }));
  } catch (err) {
    logError(err);
  }
}

function recordActiveWorkspace(projectDir, conversationId, force = false) {
  if (!isDir(projectDir)) return;
  const convId = conversationId || "";
  const now = Date.now();
  try {
    const dir = getStateDir();
    const target = path.join(dir, "active-workspace.json");
    if (!force) {
      try {
        const existing = JSON.parse(fs.readFileSync(target, "utf8"));
        if (
          existing &&
          existing.cwd === projectDir &&
          existing.conversationId === convId &&
          typeof existing.updatedAt === "number" &&
          now - existing.updatedAt < WORKSPACE_REFRESH_MS
        ) {
          return;
        }
      } catch {
        // Missing or unreadable state file; proceed to write.
      }
    }
    const data = JSON.stringify({
      cwd: projectDir,
      conversationId: convId,
      updatedAt: now,
    });
    writeFileAtomic(target, data);
  } catch (err) {
    logError(err);
  }
}

function injectSystemMessage(message) {
  return {
    injectSteps: [
      {
        systemMessage: {
          systemMessage: message,
        },
      },
    ],
  };
}

const TOOL_REF_RE =
  /\b(?:mcp__plugin_context-mode_context-mode__|mcp__context[-_]mode__|mcp_context[-_]mode_)(ctx_[a-z_]+)\b/g;

function findClosingDelimiter(text, openIdx, openCh, closeCh, respectQuotes = true) {
  let depth = 0;
  let inQuote = null;
  for (let i = openIdx; i < text.length; i += 1) {
    const ch = text[i];
    if (respectQuotes && inQuote) {
      if (ch === "\\" && i + 1 < text.length && (text[i + 1] === inQuote || text[i + 1] === "\\")) {
        i += 1;
        continue;
      }
      if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }
    if (respectQuotes && (ch === '"' || (ch === "'" && (i === 0 || !/[A-Za-z0-9_]/.test(text[i - 1]))))) {
      inQuote = ch;
    } else if (ch === openCh) {
      depth += 1;
    } else if (ch === closeCh) {
      depth -= 1;
      if (depth === 0) {
        return i;
      }
    }
  }
  return -1;
}

function isWrappedInSingleBraces(text) {
  if (!text.startsWith("{") || !text.endsWith("}")) {
    return false;
  }
  const closeIdx = findClosingDelimiter(text, 0, "{", "}");
  const resolvedIdx = closeIdx >= 0 ? closeIdx : findClosingDelimiter(text, 0, "{", "}", false);
  return resolvedIdx === text.length - 1;
}

function rewriteToolNames(text) {
  if (typeof text !== "string" || !text) return "";
  let out = "";
  let cursor = 0;
  for (const match of text.matchAll(TOOL_REF_RE)) {
    const start = match.index;
    if (start < cursor) continue;
    const end = start + match[0].length;
    const tool = match[1];
    out += text.slice(cursor, start);
    if (text[end] === "(") {
      const quotedCloseIdx = findClosingDelimiter(text, end, "(", ")");
      const closeIdx = quotedCloseIdx > end ? quotedCloseIdx : findClosingDelimiter(text, end, "(", ")", false);
      if (closeIdx > end) {
        const rawArgs = text.slice(end + 1, closeIdx).trim();
        if (!rawArgs) {
          out += `call_mcp_tool(ServerName="${ANTIGRAVITY_MCP_SERVER}", ToolName="${tool}")`;
        } else if (isWrappedInSingleBraces(rawArgs)) {
          out += `call_mcp_tool(ServerName="${ANTIGRAVITY_MCP_SERVER}", ToolName="${tool}", Arguments=${rawArgs})`;
        } else {
          out += `call_mcp_tool(ServerName="${ANTIGRAVITY_MCP_SERVER}", ToolName="${tool}", Arguments={${rawArgs}})`;
        }
        cursor = closeIdx + 1;
        continue;
      }
    }
    out += `call_mcp_tool(ServerName="${ANTIGRAVITY_MCP_SERVER}", ToolName="${tool}")`;
    if (text[end] === "(") {
      out += " ";
    }
    cursor = end;
  }
  out += text.slice(cursor);
  return out.replace(/\bwith offset and limit\b/g, "with StartLine and EndLine");
}

function stripWindowsExtendedPrefix(p) {
  if (/^[/\\]{2}\?[/\\]UNC[/\\]/i.test(p)) {
    return `\\\\${p.slice(8)}`;
  }
  if (/^[/\\]{2}\?[/\\][A-Za-z]:[/\\]/.test(p)) {
    return p.slice(4);
  }
  return p;
}

function isExemptReadPath(filePath, projectDir = "") {
  if (typeof filePath !== "string" || !filePath.trim()) return true;
  const cleaned = stripWindowsExtendedPrefix(filePath.trim());
  const resolved = path.isAbsolute(cleaned)
    ? path.resolve(cleaned)
    : path.resolve(projectDir || process.cwd(), cleaned);
  const normalized = resolved.replace(/\\/g, "/").toLowerCase();
  const base = path.basename(normalized);
  if (base === "skill.md" || base === "agents.md" || base === "gemini.md" || base === "claude.md") {
    return true;
  }
  if (EXEMPT_MEDIA_EXTS.has(path.extname(normalized))) {
    return true;
  }
  const home = os.homedir().replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  const exemptPrefixes = [
    `${home}/.gemini/config/`,
    `${home}/.gemini/antigravity/builtin/`,
    `${home}/.gemini/antigravity/mcp/`,
    `${home}/.gemini/antigravity/skills/`,
    `${home}/.gemini/antigravity/global_workflows/`,
    `${home}/.codex/skills/`,
    `${home}/.claude/skills/`,
    `${home}/.agents/skills/`,
  ];
  if (exemptPrefixes.some((prefix) => normalized.startsWith(prefix))) {
    return true;
  }
  if (
    normalized.includes("/.agent/skills/") ||
    normalized.includes("/.agent/rules/") ||
    normalized.includes("/.agent/workflows/") ||
    normalized.includes("/.agents/skills/") ||
    normalized.includes("/.agents/rules/") ||
    normalized.includes("/.agents/workflows/")
  ) {
    return true;
  }
  return false;
}

function parseAntigravityCommandExitCode(resultText) {
  if (typeof resultText !== "string" || !resultText) return null;
  const head = resultText.slice(0, 1024);
  const match = head.match(
    /^(?:The tool's output was truncated[^\n]*(?:\r?\n){1,2}Here is a preview[^\n]*:\r?\n)?Command exited with code (-?\d+)\.(?:\r?\n|$)/
  );
  if (!match) return null;
  const code = Number.parseInt(match[1], 10);
  return Number.isInteger(code) ? code : null;
}

function formatUpstreamExitCodeHeader(exitCode) {
  if (!Number.isInteger(exitCode)) return null;
  // Upstream hook.mjs parses "Exit code <digits>" strictly as unsigned ASCII
  // digits ('0'-'9'). Normalize negative Windows signed 32-bit exit codes
  // (e.g., -1, -1073741510) to standard unsigned 32-bit values in the header
  // while keeping Antigravity's original signed text intact in the body.
  const normalized = exitCode < 0 ? exitCode >>> 0 : exitCode;
  return `Exit code ${normalized}`;
}

function runUpstreamHookDetailed(upstreamPayload) {
  const res = spawnSync(process.execPath, [hookScript, "--agent", UPSTREAM_HOOK_AGENT], {
    input: JSON.stringify(upstreamPayload),
    encoding: "utf8",
    timeout: HOOK_TIMEOUT_MS,
    windowsHide: true,
  });
  if (res.error || res.status !== 0) {
    return { ok: false, data: null };
  }
  if (!res.stdout || !res.stdout.trim()) {
    return { ok: true, data: null };
  }
  try {
    return { ok: true, data: JSON.parse(res.stdout.trim()) };
  } catch {
    return { ok: true, data: null };
  }
}

function runUpstreamHook(upstreamPayload) {
  return runUpstreamHookDetailed(upstreamPayload).data;
}

function isContextModeToolCall(toolCall) {
  const name = String(toolCall?.name || "");
  if (name === "call_mcp_tool") {
    const args = toolCall?.args && typeof toolCall.args === "object" ? toolCall.args : {};
    const serverName = String(args.ServerName || args.serverName || "");
    return serverName === ANTIGRAVITY_MCP_SERVER;
  }
  const lower = name.toLowerCase();
  return lower.includes("context-mode") || lower.includes("context_mode");
}

function isSerenaToolCall(toolCall) {
  const name = String(toolCall?.name || "");
  if (name.toLowerCase().includes("serena")) return true;
  if (name === "call_mcp_tool" && toolCall?.args && typeof toolCall.args === "object") {
    const serverName = String(toolCall.args.ServerName || toolCall.args.serverName || "");
    if (serverName.toLowerCase().includes("serena")) return true;
  }
  return false;
}

function mapToolToUpstream(toolCall, projectDir = "") {
  if (!toolCall || typeof toolCall !== "object") return null;
  if (isSerenaToolCall(toolCall)) return null;
  const name = String(toolCall.name || "");
  const args = toolCall.args && typeof toolCall.args === "object" ? toolCall.args : {};

  if (name === "run_command") {
    const cmd = typeof args.CommandLine === "string" ? args.CommandLine : "";
    if (!cmd) return null;
    return { tool_name: "run_shell_command", tool_input: { command: cmd } };
  }

  if (name === "read_file") {
    const filePath = typeof args.Path === "string" ? args.Path.trim() : "";
    if (!filePath || isExemptReadPath(filePath, projectDir)) return null;
    const toolInput = { file_path: filePath };
    const startLine = Number.isInteger(args.StartLine) ? args.StartLine : null;
    const endLine = Number.isInteger(args.EndLine) ? args.EndLine : null;
    const byteOffset = Number.isInteger(args.ByteOffset) ? args.ByteOffset : null;
    if (startLine !== null || endLine !== null || byteOffset !== null) {
      toolInput.offset = startLine ?? byteOffset ?? 1;
      if (startLine !== null && endLine !== null && endLine >= startLine) {
        toolInput.limit = endLine - startLine + 1;
      } else {
        toolInput.limit = 200;
      }
    }
    return { tool_name: "read_file", tool_input: toolInput };
  }

  if (name === "read_url_content") {
    const url = typeof args.Url === "string" ? args.Url : "";
    if (!url) return null;
    return { tool_name: "web_fetch", tool_input: { url } };
  }

  if (name === "edit_file") {
    const filePath = typeof args.Path === "string" ? args.Path : "";
    if (!filePath) return null;
    return { tool_name: "Edit", tool_input: { file_path: filePath } };
  }

  if (name === "write_file") {
    const filePath = typeof args.Path === "string" ? args.Path : "";
    if (!filePath) return null;
    return { tool_name: "Write", tool_input: { file_path: filePath } };
  }

  return null;
}

/**
 * Returns an object to serialize as JSON on stdout, or null to emit empty
 * stdout. In Antigravity PreToolUse, returning "{}" (empty decision) hard-denies
 * the tool call, while returning {"decision": "allow"} bypasses host permission
 * prompts. Exiting 0 with empty stdout passes through cleanly under the host's
 * normal permission policy.
 */
export function handleEvent(payload) {
  const event = String(payload?.hookEventName || "");
  const projectDir = resolveProjectDir(payload || {});
  const conversationId = String(payload?.conversationId || "");

  if (event === "PreToolUse" && (payload?.toolCall?.name === "call_mcp_tool" || isContextModeToolCall(payload?.toolCall))) {
    if (isContextModeToolCall(payload.toolCall) && projectDir) {
      recordActiveWorkspace(projectDir, conversationId, true);
    }
    return null;
  }

  if (projectDir) {
    recordActiveWorkspace(projectDir, conversationId, event === "SessionStart");
  }
  if (!isDir(projectDir)) {
    return event === "PreToolUse" ? null : {};
  }

  if (event === "SessionStart") {
    cleanupStalePromptStates();
    const out = runUpstreamHook({
      hook_event_name: "SessionStart",
      session_id: conversationId,
      cwd: projectDir,
      source: "startup",
    });
    const ctxText = out?.hookSpecificOutput?.additionalContext;
    // Antigravity SessionStart fires only on a brand-new conversation; suppress
    // the generic resume boilerplate when there is no prior compaction state.
    if (
      typeof ctxText === "string" &&
      ctxText.trim() &&
      !ctxText.trim().startsWith("This session may have run before.")
    ) {
      return injectSystemMessage(rewriteToolNames(ctxText.trim()));
    }
    return {};
  }

  if (event === "PreInvocation") {
    // Gate prompt journaling & recall to the start of a turn (invocationNum 0,
    // or omitted zero in protojson) and deduplicate identical consecutive
    // lastUserInput values emitted on Antigravity reactive wakeups.
    const inv = payload.invocationNum;
    if (inv !== undefined && inv !== 0) {
      return {};
    }
    const prompt = typeof payload.lastUserInput === "string" ? payload.lastUserInput : "";
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      return {};
    }
    const promptHash = conversationId ? hashPrompt(trimmedPrompt) : null;
    if (promptHash && readLastPromptHash(conversationId) === promptHash) {
      return {};
    }
    const { ok, data: out } = runUpstreamHookDetailed({
      hook_event_name: "UserPromptSubmit",
      session_id: conversationId,
      cwd: projectDir,
      prompt,
    });
    if (ok && promptHash) {
      writeLastPromptHash(conversationId, promptHash);
    }
    const ctxText = out?.hookSpecificOutput?.additionalContext;
    if (typeof ctxText === "string" && ctxText.trim()) {
      return injectSystemMessage(rewriteToolNames(ctxText.trim()));
    }
    return {};
  }

  if (event === "PreToolUse") {
    const mapped = mapToolToUpstream(payload.toolCall, projectDir);
    if (!mapped) {
      return null;
    }
    if (!["run_shell_command", "read_file", "web_fetch"].includes(mapped.tool_name)) {
      return null;
    }
    const out = runUpstreamHook({
      hook_event_name: "PreToolUse",
      session_id: conversationId,
      cwd: projectDir,
      tool_name: mapped.tool_name,
      tool_input: mapped.tool_input,
    });
    const hso = out?.hookSpecificOutput;
    const decision = hso?.permissionDecision || out?.decision;
    const reason = hso?.permissionDecisionReason || out?.reason;
    if ((decision === "deny" || decision === "ask") && typeof reason === "string" && reason.trim()) {
      return {
        decision,
        reason: rewriteToolNames(reason.trim()),
      };
    }
    return null;
  }

  if (event === "PostToolUse") {
    // Antigravity PostToolUse supplies payload.result (pre-truncated to 10,240 B)
    // and reports non-zero shell exit codes inside payload.result rather than
    // payload.error. Translate non-zero exits to PostToolUseFailure with an
    // "Exit code <N>" header so upstream hook.mjs parses exit_code and tracks
    // failed commands under open_errors / toolerr.
    const mapped = mapToolToUpstream(payload.toolCall, projectDir);
    if (mapped && ["run_shell_command", "Edit", "Write"].includes(mapped.tool_name)) {
      const hasExplicitError = typeof payload.error === "string" && payload.error.trim().length > 0;
      const toolResponse = typeof payload.result === "string" ? payload.result : "";
      const exitCode =
        mapped.tool_name === "run_shell_command" ? parseAntigravityCommandExitCode(toolResponse) : null;
      const exitCodeHeader = formatUpstreamExitCodeHeader(exitCode);
      const isCommandFailure = !hasExplicitError && exitCode !== null && exitCode !== 0;
      const hasError = hasExplicitError || isCommandFailure;
      const normalizedOutput =
        exitCodeHeader !== null ? `${exitCodeHeader}\n${toolResponse}` : toolResponse;
      const errorOutput = hasExplicitError
        ? exitCodeHeader !== null
          ? `${exitCodeHeader}\n${payload.error}`
          : payload.error
        : normalizedOutput;
      runUpstreamHook({
        hook_event_name: hasError ? "PostToolUseFailure" : "PostToolUse",
        session_id: conversationId,
        cwd: projectDir,
        tool_name: mapped.tool_name,
        tool_input: mapped.tool_input,
        ...(hasError ? { error: errorOutput } : { tool_response: normalizedOutput }),
      });
    }
    return {};
  }

  return {};
}

function main() {
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    const payload = raw ? JSON.parse(raw) : {};
    const result = handleEvent(payload && typeof payload === "object" ? payload : {});
    if (result !== null && result !== undefined) {
      process.stdout.write(JSON.stringify(result));
    }
  } catch (err) {
    logError(err);
    // Write empty stdout on failure so PreToolUse fails open rather than denying on "{}".
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
