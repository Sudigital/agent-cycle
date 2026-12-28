import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { CORE_SKILLS, PLATFORMS, run } from "../lib/install.mjs";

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

test("--platform fullstack installs the shared core plus the web design base only", () => {
  const target = workspace();
  run({ target, selection: { kind: "platform", platform: "fullstack" } });
  const skills = lock(target).skills;
  for (const name of [...CORE_SKILLS, ...PLATFORMS.fullstack.skills]) assert.ok(skills.includes(name), name);
  assert.ok(existsSync(join(target, "frontend-design-web", "SKILL.md")));
  assert.ok(!existsSync(join(target, "shadcn")));
  assert.ok(!existsSync(join(target, "ui-sdk")));
  assert.ok(!existsSync(join(target, "frontend-design-mobile")));
  assert.ok(!existsSync(join(target, "tamagui")));
  assert.ok(!existsSync(join(target, "wayfinder")));
});

test("--platform mobile installs the shared core plus the mobile design base only", () => {
  const target = workspace();
  run({ target, selection: { kind: "platform", platform: "mobile" } });
  const skills = lock(target).skills;
  for (const name of [...CORE_SKILLS, ...PLATFORMS.mobile.skills]) assert.ok(skills.includes(name), name);
  assert.ok(existsSync(join(target, "frontend-design-mobile", "SKILL.md")));
  assert.ok(!existsSync(join(target, "building-native-ui")));
  assert.ok(!existsSync(join(target, "tamagui")));
  assert.ok(!existsSync(join(target, "material-design-3-ui")));
  assert.ok(!existsSync(join(target, "shadcn")));
  assert.ok(!existsSync(join(target, "frontend-design-web")));
});

test("--skill adds an on-demand UI layer to a platform base", () => {
  const target = workspace();
  run({ target, selection: { kind: "platform", platform: "fullstack", extras: ["shadcn"] } });
  const skills = lock(target).skills;
  for (const name of [...CORE_SKILLS, ...PLATFORMS.fullstack.skills, "shadcn"]) {
    assert.ok(skills.includes(name), name);
  }
  assert.ok(!skills.includes("ui-sdk"));
});

test("--core adds an on-demand skill without pulling the rest of the kit", () => {
  const target = workspace();
  run({ target, selection: { kind: "names", names: ["wayfinder"], withCore: true } });
  const skills = lock(target).skills;
  for (const name of [...CORE_SKILLS, "wayfinder"]) assert.ok(skills.includes(name), name);
  assert.ok(!skills.includes("pentest"));
});

test("--platform rejects an unknown platform and --check asserts it", () => {
  assert.throws(
    () => run({ target: workspace(), selection: { kind: "platform", platform: "watch" } }),
    /unknown platform/,
  );
  const target = workspace();
  run({ target, selection: { kind: "platform", platform: "mobile" } });
  const before = process.exitCode;
  const errors = [];
  const original = console.error;
  console.error = (line) => errors.push(line);
  try {
    run({ target, check: true, selection: { kind: "platform", platform: "fullstack" } });
  } finally {
    console.error = original;
    process.exitCode = before;
  }
  assert.ok(errors.some((line) => line.startsWith("drift: missing:")));
});

test("--check follows the profile the lock records", () => {
  const target = workspace();
  run({ target, selection: { kind: "names", names: ["tdd"] } });
  const before = process.exitCode;
  run({ target, check: true });
  assert.equal(process.exitCode, before);
});

test("an explicit --skill profile asserts against the lock", () => {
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
