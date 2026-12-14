import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { StringDecoder } from "node:string_decoder";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pluginRoot = path.resolve(__dirname, "..");
const serverPath = path.join(pluginRoot, "vendor", "context-mode", "server.mjs");

// Match context_mode_antigravity_hook.mjs so MCP calls and hook events
// attribute to one consistent upstream agent profile in ctx_stats/ctx_resume.
const UPSTREAM_MCP_AGENT = "qwen";

function isFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Context Mode 2.2.20 locates Git Bash relative to the first git.exe on PATH
 * (../bin/bash.exe or ../../bin/bash.exe). On Windows with Scoop, the first
 * git.exe is often a shim (<scoop>/shims/git.exe) whose relative paths do not
 * contain bin/bash.exe. Prepend the real Git cmd directory for this child only.
 */
function resolveGitCmdDir(env) {
  if (process.platform !== "win32") return null;
  const pathKey = Object.keys(env).find((k) => k.toLowerCase() === "path") ?? "PATH";
  const pathVal = env[pathKey] || "";
  const dirs = pathVal
    .split(path.delimiter)
    .map((entry) => entry.trim().replace(/^"+|"+$/g, ""))
    .filter(Boolean);

  let firstGitDir = null;
  for (const dir of dirs) {
    if (isFile(path.join(dir, "git.exe"))) {
      firstGitDir = dir;
      if (
        isFile(path.resolve(dir, "..", "bin", "bash.exe")) ||
        isFile(path.resolve(dir, "..", "..", "bin", "bash.exe"))
      ) {
        return null;
      }
      break;
    }
  }

  const candidates = [];
  if (firstGitDir && path.basename(firstGitDir).toLowerCase() === "shims") {
    candidates.push(path.resolve(firstGitDir, "..", "apps", "git", "current", "cmd"));
    candidates.push(path.resolve(firstGitDir, "..", "apps", "git-with-openssh", "current", "cmd"));
  }
  if (env.SCOOP) {
    candidates.push(path.join(env.SCOOP, "apps", "git", "current", "cmd"));
    candidates.push(path.join(env.SCOOP, "apps", "git-with-openssh", "current", "cmd"));
  }
  if (env.SCOOP_GLOBAL) {
    candidates.push(path.join(env.SCOOP_GLOBAL, "apps", "git", "current", "cmd"));
    candidates.push(path.join(env.SCOOP_GLOBAL, "apps", "git-with-openssh", "current", "cmd"));
  }
  if (env.ProgramData) {
    candidates.push(path.join(env.ProgramData, "scoop", "apps", "git", "current", "cmd"));
    candidates.push(path.join(env.ProgramData, "scoop", "apps", "git-with-openssh", "current", "cmd"));
  }
  if (env.USERPROFILE) {
    candidates.push(path.join(env.USERPROFILE, "scoop", "apps", "git", "current", "cmd"));
    candidates.push(path.join(env.USERPROFILE, "scoop", "apps", "git-with-openssh", "current", "cmd"));
  }
  if (env.ProgramFiles) {
    candidates.push(path.join(env.ProgramFiles, "Git", "cmd"));
  }
  if (env["ProgramFiles(x86)"]) {
    candidates.push(path.join(env["ProgramFiles(x86)"], "Git", "cmd"));
  }
  if (env.LOCALAPPDATA) {
    candidates.push(path.join(env.LOCALAPPDATA, "Programs", "Git", "cmd"));
  }

  for (const cmdDir of candidates) {
    if (
      isFile(path.join(cmdDir, "git.exe")) &&
      isFile(path.resolve(cmdDir, "..", "bin", "bash.exe"))
    ) {
      return { pathKey, cmdDir };
    }
  }
  return null;
}

let lastKnownState = null;

function readActiveWorkspace() {
  const baseDir = process.env.PLUGIN_DATA || path.join(os.tmpdir(), "context-mode-antigravity");
  const statePath = path.join(baseDir, "active-workspace.json");
  try {
    const parsed = JSON.parse(fs.readFileSync(statePath, "utf8"));
    if (parsed && typeof parsed === "object" && typeof parsed.cwd === "string" && isDir(parsed.cwd)) {
      lastKnownState = {
        cwd: parsed.cwd,
        conversationId: typeof parsed.conversationId === "string" ? parsed.conversationId : "",
      };
      return lastKnownState;
    }
  } catch {
    // Fall back to last known good state or explicit env override.
  }
  if (lastKnownState && isDir(lastKnownState.cwd)) {
    return lastKnownState;
  }
  const envWs = process.env.CONTEXT_MODE_WORKSPACE;
  if (envWs && isDir(envWs)) {
    return { cwd: envWs, conversationId: "" };
  }
  return null;
}

const CTX_UPGRADE_DISABLED_TEXT =
  "ctx_upgrade is disabled in the Antigravity adapter because upstream context-mode " +
  "does not natively support Antigravity and its upstream upgrade path mutates host " +
  "configuration for the delegated agent instead of ~/.gemini/config/plugins/context-mode/vendor/context-mode/. " +
  "Upgrade by updating the upstream bundle, verifying SHA256SUMS, replacing vendor/context-mode/, " +
  "refreshing MCP servers, and running ctx_doctor.";

const BATCH_REJECTED_TEXT =
  "Batch rejected because it contained disabled tool ctx_upgrade; retry non-upgrade requests without ctx_upgrade.";

function makeBlockedReply(id, text = CTX_UPGRADE_DISABLED_TEXT) {
  return {
    jsonrpc: "2.0",
    id,
    result: {
      isError: true,
      content: [{ type: "text", text }],
    },
  };
}

function makeJsonRpcError(id, code, message) {
  return {
    jsonrpc: "2.0",
    id,
    error: {
      code,
      message,
    },
  };
}

function isValidJsonRpcId(id) {
  return id === null || typeof id === "string" || typeof id === "number";
}

function makeBatchSiblingReply(orig) {
  if (!orig || typeof orig !== "object" || Array.isArray(orig)) {
    return makeJsonRpcError(null, -32600, "Invalid Request");
  }
  if (orig.jsonrpc !== "2.0" || typeof orig.method !== "string" || orig.method.length === 0) {
    const replyId = orig.id !== undefined && isValidJsonRpcId(orig.id) ? orig.id : null;
    return makeJsonRpcError(replyId, -32600, "Invalid Request");
  }
  if (orig.id === undefined) {
    return null;
  }
  if (!isValidJsonRpcId(orig.id)) {
    return makeJsonRpcError(null, -32600, "Invalid Request");
  }
  if (orig.method === "tools/call" && orig.params && typeof orig.params === "object" && !Array.isArray(orig.params)) {
    return makeBlockedReply(orig.id, BATCH_REJECTED_TEXT);
  }
  return makeJsonRpcError(orig.id, -32600, BATCH_REJECTED_TEXT);
}

function processSingleMessage(msg) {
  if (!msg || typeof msg !== "object" || Array.isArray(msg) || msg.method !== "tools/call") {
    return { action: "forward", msg, changed: false };
  }
  if (!msg.params || typeof msg.params !== "object" || Array.isArray(msg.params)) {
    return { action: "forward", msg, changed: false };
  }

  // Guard ctx_upgrade: upstream upgrade mutates the delegated agent's host
  // configuration rather than managing Antigravity plugins. Block both
  // requests (reply with error) and notifications without an id (drop).
  if (msg.params.name === "ctx_upgrade") {
    if (msg.id === undefined) {
      return { action: "drop" };
    }
    if (!isValidJsonRpcId(msg.id)) {
      return { action: "reply", response: makeJsonRpcError(null, -32600, "Invalid Request") };
    }
    return { action: "reply", response: makeBlockedReply(msg.id) };
  }

  const state = readActiveWorkspace();
  if (!state) {
    return { action: "forward", msg, changed: false };
  }
  const meta =
    msg.params._meta && typeof msg.params._meta === "object" && !Array.isArray(msg.params._meta)
      ? { ...msg.params._meta }
      : {};
  let changed = false;
  if (!meta["codex/sandbox-state-meta"]) {
    meta["codex/sandbox-state-meta"] = { sandboxCwd: state.cwd };
    changed = true;
  }
  if (!meta.sessionId && state.conversationId) {
    meta.sessionId = state.conversationId;
    changed = true;
  }
  if (!changed) return { action: "forward", msg, changed: false };
  return {
    action: "forward",
    changed: true,
    msg: {
      ...msg,
      params: {
        ...msg.params,
        _meta: meta,
      },
    },
  };
}

/**
 * Process one JSON-RPC line from Antigravity.
 * Returns { forward: string } to forward to server.mjs, { reply: string }
 * to answer directly without forwarding, or { drop: true } to swallow.
 */
function handleIncomingLine(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return { forward: line };
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { forward: line };
  }

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return { forward: line };
    }
    const outcomes = parsed.map((item) => processSingleMessage(item));
    const hasBlockedReply = outcomes.some((o) => o.action === "reply");
    if (hasBlockedReply) {
      const replies = [];
      for (let i = 0; i < outcomes.length; i += 1) {
        const outcome = outcomes[i];
        const orig = parsed[i];
        if (outcome.action === "reply") {
          replies.push(outcome.response);
        } else if (outcome.action === "forward") {
          const siblingReply = makeBatchSiblingReply(orig);
          if (siblingReply !== null) {
            replies.push(siblingReply);
          }
        }
      }
      return replies.length > 0 ? { reply: JSON.stringify(replies) } : { drop: true };
    }
    const forwarded = [];
    let anyChanged = false;
    for (const outcome of outcomes) {
      if (outcome.action === "drop") {
        anyChanged = true;
      } else {
        forwarded.push(outcome.msg);
        if (outcome.changed) anyChanged = true;
      }
    }
    if (forwarded.length === 0) {
      return { drop: true };
    }
    return { forward: anyChanged ? JSON.stringify(forwarded) : line };
  }

  const outcome = processSingleMessage(parsed);
  if (outcome.action === "drop") {
    return { drop: true };
  }
  if (outcome.action === "reply") {
    return { reply: JSON.stringify(outcome.response) };
  }
  return { forward: outcome.changed ? JSON.stringify(outcome.msg) : line };
}

const childEnv = { ...process.env };
const gitFix = resolveGitCmdDir(childEnv);
if (gitFix) {
  const existing = childEnv[gitFix.pathKey] || "";
  childEnv[gitFix.pathKey] = `${gitFix.cmdDir}${path.delimiter}${existing}`;
}

const child = spawn(process.execPath, [serverPath, "--agent", UPSTREAM_MCP_AGENT], {
  env: childEnv,
  stdio: ["pipe", "pipe", "inherit"],
});

child.stdin.on("error", () => {});
process.stdout.on("error", (err) => {
  if (err && err.code === "EPIPE") {
    process.exit(0);
  }
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    try {
      child.kill(sig);
    } catch {
      // Child already exited.
    }
  });
}

const decoder = new StringDecoder("utf8");
let buffer = "";

function dispatchLine(rawLine) {
  const outcome = handleIncomingLine(rawLine);
  if (outcome.drop) {
    return;
  }
  if (outcome.reply !== undefined) {
    process.stdout.write(outcome.reply + "\n");
  } else {
    child.stdin.write(outcome.forward + "\n");
  }
}

process.stdin.on("data", (chunk) => {
  buffer += decoder.write(chunk);
  let idx;
  while ((idx = buffer.indexOf("\n")) >= 0) {
    const rawLine = buffer.slice(0, idx).replace(/\r$/, "");
    buffer = buffer.slice(idx + 1);
    dispatchLine(rawLine);
  }
});

process.stdin.on("end", () => {
  buffer += decoder.end();
  if (buffer.length > 0) {
    dispatchLine(buffer.replace(/\r$/, ""));
    buffer = "";
  }
  child.stdin.end();
});

const stdoutDecoder = new StringDecoder("utf8");
let stdoutBuffer = "";

child.stdout.on("data", (chunk) => {
  stdoutBuffer += stdoutDecoder.write(chunk);
  let idx;
  let ok = true;
  while ((idx = stdoutBuffer.indexOf("\n")) >= 0) {
    const outLine = stdoutBuffer.slice(0, idx + 1);
    stdoutBuffer = stdoutBuffer.slice(idx + 1);
    ok = process.stdout.write(outLine) && ok;
  }
  if (!ok && !child.stdout.isPaused()) {
    child.stdout.pause();
    process.stdout.once("drain", () => child.stdout.resume());
  }
});

child.stdout.on("end", () => {
  stdoutBuffer += stdoutDecoder.end();
  if (stdoutBuffer.length > 0) {
    process.stdout.write(stdoutBuffer);
    stdoutBuffer = "";
  }
});

child.on("error", (err) => {
  process.stderr.write(`context-mode launcher failed: ${err.message}\n`);
  process.exit(1);
});

child.on("close", (code, signal) => {
  if (signal) {
    process.stdin.pause();
    process.removeAllListeners(signal);
    try {
      process.kill(process.pid, signal);
    } catch {
      process.exit(1);
    }
  } else {
    const exitCode = code ?? 0;
    if (!process.stdout.writable || process.stdout.destroyed) {
      process.exit(exitCode);
    } else {
      process.stdout.write("", () => process.exit(exitCode));
    }
  }
});
