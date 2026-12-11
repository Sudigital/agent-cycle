import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { CORE_SKILLS, run } from "../lib/install.mjs";

const roots = [];

function workspace() {
  const dir = mkdtempSync(join(tmpdir(), "agent-cycle-profiles-"));
  roots.push(dir);
  return join(dir, "skills");
}

function lock(target) {
  return JSON.parse(readFileSync(join(target, ".skills-lock.json"), "utf8"));
}

after(() => {
  for (const dir of roots) rmSync(dir, { recursive: true, force: true });
});

test("default install writes the core profile", () => {
  const target = workspace();
  run({ target, selection: null });
  assert.deepEqual(lock(target).skills, CORE_SKILLS);
  assert.ok(existsSync(join(target, "tdd", "SKILL.md")));
  assert.ok(!existsSync(join(target, "pentest")));
});

test("--all installs every skill", () => {
  const target = workspace();
  run({ target, selection: { kind: "all" } });
  assert.ok(existsSync(join(target, "pentest", "SKILL.md")));
  assert.ok(lock(target).skills.length > CORE_SKILLS.length);
});

test("--skill installs only the named skills", () => {
  const target = workspace();
  run({ target, selection: { kind: "names", names: ["tdd"] } });
  assert.deepEqual(lock(target).skills, ["tdd"]);
  assert.ok(existsSync(join(target, "tdd", "SKILL.md")));
  assert.ok(!existsSync(join(target, "grilling")));
});

test("a later profile prunes the skills the lock held", () => {
  const target = workspace();
  run({ target, selection: { kind: "all" } });
  run({ target });
  assert.ok(!existsSync(join(target, "pentest")));
  assert.deepEqual(lock(target).skills, CORE_SKILLS);
});

test("--check follows the profile the lock records", () => {
  const target = workspace();
  run({ target, selection: { kind: "names", names: ["tdd"] } });
  const before = process.exitCode;
  run({ target, check: true });
  assert.equal(process.exitCode, before);
});

test("an explicit profile asserts against the lock", () => {
  const target = workspace();
  run({ target, selection: { kind: "names", names: ["tdd"] } });
  const before = process.exitCode;
  const errors = [];
  const original = console.error;
  console.error = (line) => errors.push(line);
  try {
    run({ target, check: true, selection: { kind: "all" } });
  } finally {
    console.error = original;
    process.exitCode = before;
  }
  assert.ok(errors.some((line) => line.startsWith("drift: missing:")));
});

test("a lock without skills verifies as the all-skills install", () => {
  const target = workspace();
  run({ target, selection: { kind: "all" } });
  const path = join(target, ".skills-lock.json");
  const data = JSON.parse(readFileSync(path, "utf8"));
  delete data.skills;
  writeFileSync(path, JSON.stringify(data));
  const before = process.exitCode;
  run({ target, check: true });
  assert.equal(process.exitCode, before);
});

test("rejects a lock whose skill name escapes skills/", () => {
  const target = workspace();
  run({ target });
  const path = join(target, ".skills-lock.json");
  writeFileSync(path, JSON.stringify({ ...lock(target), skills: ["../.."] }));
  assert.throws(() => run({ target, check: true }), /invalid lock/);
});
