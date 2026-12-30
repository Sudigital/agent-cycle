#!/usr/bin/env node
// Installer security and packaging fixtures, run as the gate's build step.

import { spawnSync } from "node:child_process";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BIN = join(ROOT, "bin/agent-cycle.mjs");
const work = mkdtempSync(join(tmpdir(), "agent-cycle-fixtures-"));

function run(command, args, options = {}) {
  return spawnSync(command, args, { encoding: "utf8", ...options });
}

function must(result, label) {
  if (result.status !== 0) {
    console.error(`${label} failed:\n${result.stdout ?? ""}${result.stderr ?? ""}`);
    process.exit(1);
  }
}

function mustFail(result, label) {
  if (result.status === 0) {
    console.error(`${label} was accepted`);
    process.exit(1);
  }
}

function cli(args, cwd) {
  return run(process.execPath, [BIN, ...args], { cwd });
}

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

try {
  // Install into a fixture and reject tampering.
  const skills = join(work, "skills");
  must(cli(["install", "--target", skills]), "install fixture");
  must(cli(["--check", "--target", skills]), "verify fixture");
  writeFileSync(join(skills, "tdd", "SKILL.md"), `${readFileSync(join(skills, "tdd", "SKILL.md"), "utf8")}tampered\n`);
  mustFail(cli(["--check", "--target", skills]), "tampered copy");

  // --both layout.
  const project = join(work, "project");
  must(cli(["install", "--target", project, "--both"]), "install --both");
  must(cli(["--check", "--target", project, "--both"]), "verify --both");

  // Contract install and tamper rejection.
  const contract = join(work, "project-docs");
  must(cli(["install", "--target", contract, "--both", "--with-docs"]), "install contract");
  for (const rel of [
    "CLAUDE.md",
    "docs/agents/tracker.md",
    "adapters/notion/schema.md",
    "docs/agents/gate-runner.mjs",
  ]) {
    if (!existsSync(join(contract, rel))) {
      console.error(`contract fixture missing ${rel}`);
      process.exit(1);
    }
  }
  must(cli(["--check", "--target", contract, "--both", "--with-docs"]), "verify contract");
  writeFileSync(
    join(contract, "docs/agents/tracker.md"),
    `${readFileSync(join(contract, "docs/agents/tracker.md"), "utf8")}tampered\n`,
  );
  mustFail(cli(["--check", "--target", contract, "--both", "--with-docs"]), "tampered contract");

  // A lock path must not escape the target.
  const mal = join(work, "mal");
  write(join(mal, "outside/victim"), "keep\n");
  mkdirSync(join(mal, "target"), { recursive: true });
  write(
    join(mal, "target/.skills-lock.json"),
    '{"source":"x","ref":"x","commit":null,"files":{"../../outside/victim":"x"}}\n',
  );
  mustFail(cli(["install", "--target", join(mal, "target")]), "escaping lock");
  if (readFileSync(join(mal, "outside/victim"), "utf8") !== "keep\n") {
    console.error("escaping lock modified the victim");
    process.exit(1);
  }

  // Symlinked destinations and targets are refused.
  const sym = join(work, "sym");
  write(join(sym, "victim"), "keep\n");
  mkdirSync(join(sym, "tdd"), { recursive: true });
  symlinkSync("../victim", join(sym, "tdd/SKILL.md"));
  mustFail(cli(["install", "--target", sym]), "symlinked destination");
  if (readFileSync(join(sym, "victim"), "utf8") !== "keep\n" || !lstatSync(join(sym, "victim")).isFile()) {
    console.error("symlinked destination modified the victim");
    process.exit(1);
  }
  const link = join(work, "skills-link");
  symlinkSync(skills, link);
  mustFail(cli(["--check", "--target", link]), "symlinked target");

  // The packed tarball installs and verifies.
  const packDir = join(work, "pack");
  mkdirSync(packDir, { recursive: true });
  const npm = run("npm", ["--version"]);
  const packed =
    npm.status === 0
      ? run("npm", ["pack", "--silent", "--pack-destination", packDir], { cwd: ROOT })
      : run("bun", ["pm", "pack", "--quiet", "--destination", packDir], { cwd: ROOT });
  must(packed, "pack tarball");
  const tarball = packed.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.endsWith(".tgz"))
    .pop();
  if (!tarball) {
    console.error(`cannot find packed tarball in output: ${packed.stdout}`);
    process.exit(1);
  }
  const tarballPath = resolve(packDir, tarball);
  const extract = join(work, "extract");
  mkdirSync(extract, { recursive: true });
  must(run("tar", ["-xzf", tarballPath, "-C", extract]), "extract tarball");
  const packedBin = join(extract, "package/bin/agent-cycle.mjs");
  const packedTarget = join(work, "packed");
  must(
    run(process.execPath, [packedBin, "install", "--target", packedTarget, "--both", "--with-docs"]),
    "install packed",
  );
  must(
    run(process.execPath, [packedBin, "--check", "--target", packedTarget, "--both", "--with-docs"]),
    "verify packed",
  );

  console.log("installer fixtures passed");
} finally {
  rmSync(work, { recursive: true, force: true });
}
