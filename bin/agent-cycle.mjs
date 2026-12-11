#!/usr/bin/env node
// Copy-in installer for the agent-cycle skill kit.

import { run } from "../lib/install.mjs";

const USAGE = `agent-cycle

Usage:
  agent-cycle install --target <dir> [--both] [--with-docs] [profile]
  agent-cycle --check --target <dir> [--both] [--with-docs] [--strict] [profile]
  agent-cycle help

Options:
  -t, --target <dir>  skills directory (or project root with --both)
      --both          install into <root>/.omp/skills and <root>/.claude/skills
      --with-docs     also vendor CLAUDE.md, docs/agents, and adapters into a
                      fresh project root (requires --both, refuses to overwrite)
      --check         verify the copy against the lock; writes nothing
      --strict        with --check, fail on any file the lock does not name
      --core          the eight skills the five-stage cycle reads (default)
      --all           every skill in the kit
      --skill <name>  one skill; repeat or comma-separate; unknown names error

  --core, --all, and --skill are mutually exclusive. --check with no profile
  verifies the profile the lock records.
`;

function parseArgs(argv) {
  const args = {
    command: "install",
    target: ".",
    both: false,
    check: false,
    withDocs: false,
    strict: false,
    help: false,
    selection: null,
  };

  function select(kind, names = []) {
    if (args.selection && args.selection.kind !== kind) {
      throw new Error("choose only one of --core, --all, or --skill");
    }
    if (kind !== "names") {
      args.selection = { kind };
      return;
    }
    if (!args.selection) args.selection = { kind, names: [] };
    args.selection.names.push(...names);
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--both") args.both = true;
    else if (arg === "--check") args.check = true;
    else if (arg === "--with-docs") args.withDocs = true;
    else if (arg === "--strict") args.strict = true;
    else if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg === "--core") select("core");
    else if (arg === "--all") select("all");
    else if (arg === "--skill" || arg.startsWith("--skill=")) {
      const value = arg === "--skill" ? argv[++i] : arg.slice("--skill=".length);
      if (!value) throw new Error("--skill needs at least one skill name");
      const names = value
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean);
      if (names.length === 0) throw new Error("--skill needs at least one skill name");
      select("names", names);
    } else if (arg === "--target" || arg === "-t") {
      const value = argv[++i];
      if (!value) throw new Error("--target needs a directory");
      args.target = value;
    } else if (arg.startsWith("--target=")) {
      args.target = arg.slice("--target=".length);
    } else if (arg === "install" || arg === "check") {
      args.command = arg;
      args.check = arg === "check";
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  return args;
}

try {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) console.log(USAGE);
  else run(args);
} catch (error) {
  console.error(`error: ${error instanceof Error ? error.message : "unknown error"}`);
  process.exit(1);
}
