import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { prune, readLock, verify, writeLock } from "./lock.mjs";
import { CONTRACT_LOCK, LOCK_NAME, META, ROOT, SKILLS_DIR } from "./meta.mjs";
import { assertNoSymlinkPath, hashFile, installFile, openTarget, safeJoin, walk } from "./paths.mjs";

// The skills the five-stage cycle reads: Plan (grill-with-docs, grilling,
// domain-modeling, to-spec), Task (notion-cli is the worked adapter), Build
// (tdd), Verify (code-review-and-quality), Reset (handoff). Everything else is
// on demand.
export const CORE_SKILLS = [
  "grill-with-docs",
  "grilling",
  "domain-modeling",
  "to-spec",
  "notion-cli",
  "tdd",
  "code-review-and-quality",
  "handoff",
];

function listTree(dir, prefix) {
  const files = {};
  for (const rel of walk(dir)) files[prefix ? `${prefix}/${rel}` : rel] = hashFile(join(dir, rel));
  return files;
}

function availableSkills() {
  return readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(SKILLS_DIR, entry.name, "SKILL.md")))
    .map((entry) => entry.name)
    .sort();
}

export function resolveSkills(selection) {
  if (!selection || selection.kind === "core") return CORE_SKILLS;
  if (selection.kind === "all") return availableSkills();
  const names = [...new Set(selection.names)].sort();
  if (names.length === 0) throw new Error("--skill needs at least one skill name");
  const known = new Set(availableSkills());
  for (const name of names) {
    if (!known.has(name)) throw new Error(`unknown skill: ${name}; known: ${[...known].join(", ")}`);
  }
  return names;
}

function lockSkills(lock) {
  return Array.isArray(lock.skills) ? lock.skills : availableSkills();
}

function buildSkillMap(names) {
  const files = {};
  for (const name of names) {
    const dir = join(SKILLS_DIR, name);
    if (!existsSync(dir)) throw new Error(`skill no longer in the kit: ${name}`);
    Object.assign(files, listTree(dir, name));
  }
  return files;
}

// Contract sources keyed by their install path: docs/agents/gates/ts.md ships
// as .claude/rules/ts.md so Claude Code loads it only for matching paths, and
// hosts without path-scoped rules read the same file on demand.
function buildContractSources() {
  const sources = { "CLAUDE.md": join(ROOT, "CLAUDE.md") };
  for (const dir of ["docs/agents", "adapters"]) {
    const full = join(ROOT, dir);
    if (!existsSync(full)) continue;
    for (const rel of walk(full)) {
      if (dir === "docs/agents" && rel.startsWith("gates/")) continue;
      sources[`${dir}/${rel}`] = join(full, rel);
    }
  }
  const gates = join(ROOT, "docs/agents/gates");
  if (existsSync(gates)) {
    for (const rel of walk(gates)) {
      if (rel.endsWith(".md")) sources[`.claude/rules/${rel}`] = join(gates, rel);
    }
  }
  return sources;
}

function buildContractMap() {
  const files = {};
  for (const [rel, from] of Object.entries(buildContractSources())) files[rel] = hashFile(from);
  return files;
}

function install(target, selection) {
  const root = openTarget(target, { create: true });
  const skills = resolveSkills(selection);
  const files = buildSkillMap(skills);
  const previous = readLock(root);
  for (const rel of Object.keys(files)) installFile(root, rel, join(SKILLS_DIR, rel));
  prune(root, previous?.files, files);
  writeLock(root, files, { skills });
  console.log(`installed ${Object.keys(files).length} files (${skills.length} skills) into ${root} (${META.ref})`);
}

function check(target, { strict, selection }) {
  const root = openTarget(target, { create: false });
  const lock = readLock(root);
  if (!lock) throw new Error(`no ${LOCK_NAME} in ${root}; run install first`);
  // With no explicit profile, verify what the lock records, so an --all copy
  // does not read as drift after a core default.
  const skills = selection ? resolveSkills(selection) : lockSkills(lock);
  const expected = buildSkillMap(skills);
  const problems = verify(root, lock, expected, { strict });
  if (problems.length > 0) {
    for (const problem of problems) console.error(`drift: ${problem}`);
    process.exitCode = 1;
    return;
  }
  console.log(`verified ${Object.keys(expected).length} files (${skills.length} skills) in ${root} (${lock.ref})`);
}

function installContract(root) {
  const sources = buildContractSources();
  for (const rel of Object.keys(sources)) {
    if (existsSync(safeJoin(root, rel))) {
      throw new Error(`refusing to overwrite existing ${rel}; merge the contract manually`);
    }
  }
  const files = {};
  for (const [rel, from] of Object.entries(sources)) {
    installFile(root, rel, from);
    files[rel] = hashFile(from);
  }
  writeLock(root, files, { name: CONTRACT_LOCK });
  console.log(`installed ${Object.keys(files).length} contract files into ${root}`);
}

function checkContract(root) {
  const lock = readLock(root, CONTRACT_LOCK);
  if (!lock) throw new Error(`no ${CONTRACT_LOCK} in ${root}; install with --with-docs first`);
  const problems = verify(root, lock, buildContractMap(), { strict: false });
  if (problems.length > 0) {
    for (const problem of problems) console.error(`drift: ${problem}`);
    process.exitCode = 1;
    return;
  }
  console.log(`verified ${Object.keys(lock.files).length} contract files in ${root} (${lock.ref})`);
}

export function run(args) {
  if (args.withDocs && !args.both) throw new Error("--with-docs requires --both (project layout)");

  const root = openTarget(args.target, { create: !args.check });
  const targets = args.both ? [join(root, ".omp", "skills"), join(root, ".claude", "skills")] : [root];
  for (const target of targets) {
    if (args.both) assertNoSymlinkPath(root, target);
    if (args.check) check(target, { strict: args.strict, selection: args.selection });
    else install(target, args.selection);
  }
  if (args.withDocs) {
    if (args.check) checkContract(root);
    else installContract(root);
  } else if (args.both) {
    console.error("note: skills only; use --with-docs on a fresh project for CLAUDE.md, docs/agents, and adapters");
  }
}
