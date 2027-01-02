import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const RUNNER = fileURLToPath(new URL("../docs/agents/gate-runner.mjs", import.meta.url));
const roots = [];

function repo() {
  const dir = mkdtempSync(join(tmpdir(), "agent-cycle-gate-"));
  roots.push(dir);
  git(dir, ["init", "-q"]);
  git(dir, ["config", "user.email", "gate@example.com"]);
  git(dir, ["config", "user.name", "Gate Test"]);
  writeFileSync(join(dir, "file.txt"), "one\n");
  git(dir, ["add", "file.txt"]);
  git(dir, ["commit", "-q", "-m", "init"]);
  return dir;
}

function git(cwd, args) {
  const result = spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function gate(cwd, args) {
  return spawnSync(process.execPath, [RUNNER, "--cwd", cwd, ...args], { encoding: "utf8" });
}

after(() => {
  for (const dir of roots) rmSync(dir, { recursive: true, force: true });
});

test("runs steps in order and reuses a passed stamp for the same HEAD and worktree", () => {
  const cwd = repo();
  const first = gate(cwd, [
    "--stack",
    "ts",
    "--step",
    "one=node -e \"console.log('one')\"",
    "--step",
    "two=node -e \"console.log('two')\"",
  ]);
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /gate: passed ts/);
  const second = gate(cwd, [
    "--stack",
    "ts",
    "--step",
    "one=node -e \"console.log('one')\"",
    "--step",
    "two=node -e \"console.log('two')\"",
  ]);
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /reusing passed ts gate/);
  assert.match(second.stdout, /one — exit 0 \(reused\)/);
});

test("a changed worktree or HEAD invalidates the stamp", () => {
  const cwd = repo();
  const args = ["--stack", "ts", "--step", 'one=node -e "process.exit(0)"'];
  assert.equal(gate(cwd, args).status, 0);
  writeFileSync(join(cwd, "file.txt"), "two\n");
  const dirty = gate(cwd, args);
  assert.equal(dirty.status, 0, dirty.stderr);
  assert.match(dirty.stdout, /gate: running ts gate/);
  assert.doesNotMatch(dirty.stdout, /reusing/);
  git(cwd, ["add", "file.txt"]);
  git(cwd, ["commit", "-q", "-m", "change"]);
  const committed = gate(cwd, args);
  assert.match(committed.stdout, /gate: running ts gate/);
});

test("failed step stops the gate and failed stamps are never reused", () => {
  const cwd = repo();
  const args = [
    "--stack",
    "ts",
    "--step",
    "bad=node -e \"console.error('boom'); process.exit(3)\"",
    "--step",
    "never=node -e \"require('fs').writeFileSync('never.txt','x')\"",
  ];
  const first = gate(cwd, args);
  assert.equal(first.status, 1);
  assert.match(first.stderr, /gate FAILED/);
  assert.match(first.stderr, /bad/);
  assert.equal(exists(cwd, "never.txt"), false);
  const second = gate(cwd, args);
  assert.match(second.stdout, /gate: running ts gate/);
  assert.doesNotMatch(second.stdout, /reusing/);
});

test("warning and error output fails an otherwise green step", () => {
  const cwd = repo();
  const warning = gate(cwd, ["--stack", "ts", "--step", "lint=node -e \"console.log('warning: avoid this')\""]);
  assert.equal(warning.status, 1);
  assert.match(warning.stderr, /warning\/error output/);
  assert.match(warning.stderr, /warning: avoid this/);

  const counted = gate(cwd, [
    "--stack",
    "lint",
    "--step",
    "lint=node -e \"console.log('0 warnings found'); console.log('all good')\"",
  ]);
  assert.equal(counted.status, 0, counted.stderr);
});

test("a step that mutates the working tree fails instead of stamping", () => {
  const cwd = repo();
  const result = gate(cwd, [
    "--stack",
    "ts",
    "--step",
    "format=node -e \"require('fs').writeFileSync('file.txt','formatted\\n')\"",
  ]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /working tree changed during the gate/);
  const rerun = gate(cwd, ["--stack", "ts", "--step", 'format=node -e "process.exit(0)"']);
  assert.match(rerun.stdout, /gate: running ts gate/);
});

test("a timed out step fails the gate, kills its child, and is not reused", () => {
  const cwd = repo();
  const result = spawnSync(
    process.execPath,
    [
      RUNNER,
      "--cwd",
      cwd,
      "--stack",
      "ts",
      "--step",
      "hang=node -e \"setTimeout(() => require('fs').writeFileSync('late.txt','late'), 900); setTimeout(() => {}, 5000)\"",
      "--step-timeout",
      "0.4",
      "--step",
      "never=node -e \"console.log('ran')\"",
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /timed out after 0\.4s/);
  assert.doesNotMatch(result.stdout, /never/);
  assert.equal(exists(cwd, "late.txt"), false);
  const stamp = JSON.parse(readFileSync(join(cwd, ".git", "agent-cycle-gate-ts.json"), "utf8"));
  assert.equal(stamp.exit, 1);
});

test("a config step object sets its own timeout, and a changed timeout invalidates the stamp", () => {
  const cwd = repo();
  writeFileSync(
    join(cwd, "gate.config.json"),
    JSON.stringify({
      ts: {
        test: "node -e \"console.log('test')\"",
        build: { command: "node -e \"console.log('build')\"", timeoutMs: 20000 },
      },
    }),
  );
  assert.equal(gate(cwd, ["--stack", "ts"]).status, 0);
  writeFileSync(
    join(cwd, "gate.config.json"),
    JSON.stringify({
      ts: {
        test: "node -e \"console.log('test')\"",
        build: { command: "node -e \"console.log('build')\"", timeoutMs: 30000 },
      },
    }),
  );
  const changed = gate(cwd, ["--stack", "ts"]);
  assert.match(changed.stdout, /gate: running ts gate/);
});

test("changing the step list invalidates the stamp", () => {
  const cwd = repo();
  assert.equal(gate(cwd, ["--stack", "ts", "--step", 'a=node -e "process.exit(0)"']).status, 0);
  const changed = gate(cwd, ["--stack", "ts", "--step", 'b=node -e "process.exit(0)"']);
  assert.match(changed.stdout, /gate: running ts gate/);
});

test("config file selects a stack and its ordered steps", () => {
  const cwd = repo();
  writeFileSync(
    join(cwd, "gate.config.json"),
    JSON.stringify({ ts: { test: "node -e \"console.log('test')\"", build: "node -e \"console.log('build')\"" } }),
  );
  const result = gate(cwd, ["--stack", "ts"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /test — exit 0/);
  assert.match(result.stdout, /build — exit 0/);
  const stamp = JSON.parse(readFileSync(join(cwd, ".git", "agent-cycle-gate-ts.json"), "utf8"));
  assert.equal(stamp.exit, 0);
  assert.deepEqual(
    stamp.steps.map((step) => step.name),
    ["test", "build"],
  );
  assert.equal(stamp.steps[1].timeoutMs, 300000);
});

function exists(cwd, rel) {
  try {
    readFileSync(join(cwd, rel));
    return true;
  } catch {
    return false;
  }
}
