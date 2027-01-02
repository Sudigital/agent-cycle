#!/usr/bin/env node
// Portable gate runner: one ordered sequence, warning scan, and a passed stamp
// keyed by HEAD + worktree so one change is gated once.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const WARNING_COUNT = /\b([0-9]+|no)\s+warnings?\b/i;
const WARNING_OR_ERROR = /(^|[^A-Za-z0-9_])(warning|error)(\s*[:\[]| TS\d+)|^\(!\)/i;
const STACK_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const MAX_BUFFER = 256 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000;

function normalizeSteps(steps) {
  if (!Array.isArray(steps) || steps.length === 0) throw new Error("gate needs at least one step");
  const seen = new Set();
  return steps.map((step, index) => {
    if (!step || typeof step !== "object") throw new Error(`gate step ${index} must be an object`);
    const { name, command } = step;
    if (typeof name !== "string" || name.trim() === "") throw new Error(`gate step ${index} has no name`);
    if (typeof command !== "string" || command.trim() === "") throw new Error(`gate step ${name} has no command`);
    const timeoutMs = step.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) throw new Error(`gate step ${name} has an invalid timeoutMs`);
    if (seen.has(name)) throw new Error(`duplicate gate step: ${name}`);
    seen.add(name);
    return { name, command, timeoutMs };
  });
}

function git(cwd, args) {
  return spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8", maxBuffer: MAX_BUFFER });
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function workingTreeDigest(top, cwd) {
  const chunks = [];
  const diff = git(cwd, ["diff", "HEAD", "--binary", "--no-ext-diff"]);
  if (diff.status === 0) {
    chunks.push(`head:${diff.stdout}`);
  } else {
    const cached = git(cwd, ["diff", "--cached", "--binary", "--no-ext-diff"]);
    const unstaged = git(cwd, ["diff", "--binary", "--no-ext-diff"]);
    chunks.push(`cached:${cached.status === 0 ? cached.stdout : ""}`);
    chunks.push(`unstaged:${unstaged.status === 0 ? unstaged.stdout : ""}`);
  }
  const others = git(cwd, ["ls-files", "--others", "--exclude-standard", "-z"]);
  const files = others.status === 0 ? others.stdout.split("\0").filter(Boolean).sort() : [];
  for (const rel of files) {
    const full = join(top, rel);
    const body = existsSync(full) ? readFileSync(full) : Buffer.from("missing");
    chunks.push(`untracked:${rel}:${sha256(body)}`);
  }
  return sha256(chunks.join("\0"));
}

function gitState(cwd) {
  const gitDir = git(cwd, ["rev-parse", "--absolute-git-dir"]);
  if (gitDir.status !== 0) return null;
  const top = git(cwd, ["rev-parse", "--show-toplevel"]);
  if (top.status !== 0) return null;
  const head = git(cwd, ["rev-parse", "HEAD"]);
  const root = top.stdout.trim();
  return {
    gitDir: gitDir.stdout.trim(),
    head: head.status === 0 ? head.stdout.trim() : "none",
    worktree: workingTreeDigest(root, cwd),
  };
}

function stampPath(gitDir, stack) {
  return join(gitDir, `agent-cycle-gate-${stack}.json`);
}

function logPath(gitDir, stack) {
  return gitDir ? join(gitDir, `agent-cycle-gate-${stack}.log`) : join(tmpdir(), `agent-cycle-gate-${stack}.log`);
}

function readStamp(path) {
  try {
    const stamp = JSON.parse(readFileSync(path, "utf8"));
    if (!stamp || typeof stamp !== "object" || !Array.isArray(stamp.steps)) return null;
    return stamp;
  } catch {
    return null;
  }
}

function writeStamp(path, stamp) {
  const temp = `${path}.${process.pid}.tmp`;
  writeFileSync(temp, `${JSON.stringify(stamp, null, 2)}\n`);
  renameSync(temp, path);
}

function sameSteps(a, b) {
  if (a.length !== b.length) return false;
  return a.every(
    (step, index) =>
      step.name === b[index].name &&
      step.command === b[index].command &&
      (step.timeoutMs ?? DEFAULT_TIMEOUT_MS) === (b[index].timeoutMs ?? DEFAULT_TIMEOUT_MS),
  );
}

function scanWarnings(text) {
  const hits = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line || WARNING_COUNT.test(line)) continue;
    if (WARNING_OR_ERROR.test(line)) hits.push(line.trim());
  }
  return hits;
}

function tail(text, lines = 60) {
  const all = text.trimEnd().split(/\r?\n/);
  return all.slice(-lines).join("\n");
}

function runStep(step, cwd, logFile) {
  const result = spawnSync(step.command, {
    cwd,
    shell: true,
    encoding: "utf8",
    maxBuffer: MAX_BUFFER,
    timeout: step.timeoutMs,
    killSignal: "SIGKILL",
    detached: true,
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
  });
  if (result.error?.code === "ETIMEDOUT" && result.pid) {
    try {
      process.kill(-result.pid, "SIGKILL");
    } catch {
      // Process group already gone.
    }
  }
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  appendFileSync(logFile, `\n==> ${step.name}: ${step.command}\n${output}`);
  if (result.error?.code === "ETIMEDOUT") {
    const seconds = step.timeoutMs % 1000 === 0 ? `${step.timeoutMs / 1000}` : `${(step.timeoutMs / 1000).toFixed(1)}`;
    return { ok: false, exitCode: 1, reason: `timed out after ${seconds}s`, output };
  }
  const exitCode = typeof result.status === "number" ? result.status : 1;
  const hits = scanWarnings(output);
  if (exitCode !== 0) return { ok: false, exitCode, reason: "non-zero exit", output };
  if (hits.length > 0) return { ok: false, exitCode: 1, reason: "warning/error output", output };
  return { ok: true, exitCode: 0, output };
}

export function runGate({ stack = "default", steps, cwd = process.cwd(), reuse = true, logger = console }) {
  if (typeof stack !== "string" || !STACK_NAME.test(stack)) throw new Error(`invalid gate stack: ${stack}`);
  const planned = normalizeSteps(steps);
  const root = resolve(cwd);
  const before = gitState(root);
  const stampFile = before ? stampPath(before.gitDir, stack) : null;
  const logFile = logPath(before?.gitDir ?? null, stack);

  if (before && reuse) {
    const stamp = readStamp(stampFile);
    if (
      stamp &&
      stamp.exit === 0 &&
      stamp.head === before.head &&
      stamp.worktree === before.worktree &&
      sameSteps(stamp.steps, planned)
    ) {
      logger.log(
        `gate: reusing passed ${stack} gate (HEAD ${before.head.slice(0, 12)}, worktree ${before.worktree.slice(0, 12)})`,
      );
      for (const step of planned) logger.log(`    ${step.name} — exit 0 (reused)`);
      return { exitCode: 0, reused: true, head: before.head, worktree: before.worktree, stamp: stampFile };
    }
  }

  logger.log(`gate: running ${stack} gate (${planned.length} steps)`);
  writeFileSync(
    logFile,
    `gate ${stack}\nHEAD ${before?.head ?? "unknown"}\nworktree ${before?.worktree ?? "unknown"}\n`,
  );
  const results = [];

  const fail = (message, detail = "") => {
    if (before) {
      writeStamp(stampFile, {
        version: 1,
        stack,
        head: before.head,
        worktree: before.worktree,
        steps: planned,
        exit: 1,
        results,
        at: new Date().toISOString(),
      });
    }
    logger.error(`gate FAILED: ${message}`);
    if (detail) logger.error(detail);
    logger.error(`log: ${logFile}`);
    return { exitCode: 1, reused: false, head: before?.head ?? null, worktree: before?.worktree ?? null };
  };

  for (const step of planned) {
    logger.log(`==> ${step.name}`);
    const result = runStep(step, root, logFile);
    if (!result.ok) {
      const hits = scanWarnings(result.output);
      const detail = [
        `step: ${step.name} (${result.reason})`,
        hits.length > 0 ? `matched:\n${hits.slice(0, 20).join("\n")}` : "",
        `tail:\n${tail(result.output)}`,
      ]
        .filter(Boolean)
        .join("\n");
      return fail(`at ${step.name} (${result.reason})`, detail);
    }
    results.push({ name: step.name, command: step.command, timeoutMs: step.timeoutMs, exit: 0 });
    logger.log(`    ${step.name} — exit 0`);
  }

  const after = gitState(root);
  if (before && after) {
    if (after.head !== before.head) {
      return fail("HEAD changed during the gate; rerun on the new HEAD");
    }
    if (after.worktree !== before.worktree) {
      return fail("working tree changed during the gate (a step mutated files); review the diff and rerun");
    }
    writeStamp(stampFile, {
      version: 1,
      stack,
      head: after.head,
      worktree: after.worktree,
      steps: planned,
      exit: 0,
      results,
      at: new Date().toISOString(),
    });
    logger.log(
      `gate: passed ${stack} (HEAD ${after.head.slice(0, 12)}, worktree ${after.worktree.slice(0, 12)}) — stamp ${stampFile}`,
    );
    return { exitCode: 0, reused: false, head: after.head, worktree: after.worktree, stamp: stampFile };
  }

  logger.log(`gate: passed ${stack}`);
  return { exitCode: 0, reused: false, head: null, worktree: null, stamp: null };
}

export function loadGateSteps(config, stack) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("gate config must be an object of stack names to steps");
  }
  const stacks = Object.keys(config);
  if (stacks.length === 0) throw new Error("gate config has no stacks");
  const selected = stack ?? (stacks.length === 1 ? stacks[0] : null);
  if (!selected) throw new Error(`gate config has several stacks (${stacks.join(", ")}); pass --stack`);
  if (!Object.hasOwn(config, selected)) throw new Error(`gate config has no stack: ${selected}`);
  const value = config[selected];
  if (Array.isArray(value)) return normalizeSteps(value);
  if (!value || typeof value !== "object") throw new Error(`gate stack ${selected} must list steps`);
  return normalizeSteps(
    Object.entries(value).map(([name, entry]) => {
      if (typeof entry === "string") return { name, command: entry };
      if (!entry || typeof entry !== "object") throw new Error(`gate step ${name} must be a command string or object`);
      return { name, command: entry.command, timeoutMs: entry.timeoutMs };
    }),
  );
}

function parseCli(argv) {
  const options = { stack: null, config: null, cwd: null, reuse: true, timeoutMs: undefined, steps: [], help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = () => {
      const next = argv[++i];
      if (!next) throw new Error(`${arg} needs a value`);
      return next;
    };
    if (arg === "--stack") options.stack = value();
    else if (arg.startsWith("--stack=")) options.stack = arg.slice("--stack=".length);
    else if (arg === "--config") options.config = value();
    else if (arg.startsWith("--config=")) options.config = arg.slice("--config=".length);
    else if (arg === "--cwd") options.cwd = value();
    else if (arg.startsWith("--cwd=")) options.cwd = arg.slice("--cwd=".length);
    else if (arg === "--no-reuse") options.reuse = false;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--step") {
      const pair = value();
      const at = pair.indexOf("=");
      if (at <= 0 || at === pair.length - 1) throw new Error("--step needs name=command");
      options.steps.push({ name: pair.slice(0, at), command: pair.slice(at + 1) });
    } else if (arg === "--step-timeout" || arg.startsWith("--step-timeout=")) {
      const raw = arg === "--step-timeout" ? value() : arg.slice("--step-timeout=".length);
      const seconds = Number(raw);
      if (!Number.isFinite(seconds) || seconds <= 0) throw new Error("--step-timeout needs positive seconds");
      options.timeoutMs = Math.round(seconds * 1000);
    } else throw new Error(`unknown argument: ${arg}`);
  }
  return options;
}

function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.help) {
    console.log(`gate-runner

Usage:
  gate-runner --config gate.config.json --stack <name> [--cwd <dir>] [--no-reuse]
  gate-runner --stack <name> --step <name>=<command> [--step <name>=<command>]... [--step-timeout 120] [--cwd <dir>]

Runs the stack's steps in order, fails on the first non-zero exit, warning/error
line, or step timeout (default 300s; set timeoutMs on a config step object), and
writes a passed stamp under the git directory keyed by HEAD and worktree. A passed
stamp with the same HEAD, worktree, and steps is reused without rerunning.
`);
    return;
  }
  const cwd = resolve(options.cwd ?? process.cwd());
  let steps = options.steps.map((step) => ({ ...step, timeoutMs: options.timeoutMs }));
  if (steps.length === 0) {
    const configFile = resolve(cwd, options.config ?? "gate.config.json");
    if (!existsSync(configFile)) throw new Error(`gate config not found: ${configFile} (pass --config or --step)`);
    let config;
    try {
      config = JSON.parse(readFileSync(configFile, "utf8"));
    } catch (error) {
      throw new Error(`cannot parse ${configFile}: ${error.message}`);
    }
    steps = loadGateSteps(config, options.stack);
  }
  if (options.timeoutMs !== undefined) {
    steps = steps.map((step) => ({ ...step, timeoutMs: options.timeoutMs }));
  }
  const result = runGate({ stack: options.stack ?? "default", steps, cwd, reuse: options.reuse });
  process.exitCode = result.exitCode;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  try {
    main();
  } catch (error) {
    console.error(`gate error: ${error instanceof Error ? error.message : "unknown error"}`);
    process.exitCode = 2;
  }
}
