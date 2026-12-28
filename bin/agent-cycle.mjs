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
      --core          the nine shared skills the five-stage cycle reads (default)
      --all           every skill in the kit
      --platform <name>  core plus a platform base: fullstack | mobile
      --skill <name>  one skill; repeat or comma-separate; unknown names error.
                      Alone, installs only those skills. With --core or
                      --platform, adds them (e.g. --core --skill wayfinder or
                      --platform fullstack --skill shadcn).
      --all takes no other profile or --skill; --core takes no --platform.
      --check with no profile verifies the profile the lock records.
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
    core: false,
    all: false,
    platform: null,
    names: [],
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--both") args.both = true;
    else if (arg === "--check") args.check = true;
    else if (arg === "--with-docs") args.withDocs = true;
    else if (arg === "--strict") args.strict = true;
    else if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg === "--core") args.core = true;
    else if (arg === "--all") args.all = true;
    else if (arg === "--platform" || arg.startsWith("--platform=")) {
      const value = arg === "--platform" ? argv[++i] : arg.slice("--platform=".length);
      if (!value) throw new Error("--platform needs a name");
      if (args.platform) throw new Error("choose only one --platform");
      args.platform = value;
    } else if (arg === "--skill" || arg.startsWith("--skill=")) {
      const value = arg === "--skill" ? argv[++i] : arg.slice("--skill=".length);
      if (!value) throw new Error("--skill needs at least one skill name");
      const names = value
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean);
      if (names.length === 0) throw new Error("--skill needs at least one skill name");
      args.names.push(...names);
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
  if (args.core && (args.all || args.platform)) {
    throw new Error("--core takes no --all or --platform");
  }
  if (args.all && (args.platform || args.names.length > 0)) {
    throw new Error("--all takes no --platform or --skill");
  }
  if (args.platform) {
    args.selection = { kind: "platform", platform: args.platform, extras: args.names };
  } else if (args.names.length > 0) {
    args.selection = { kind: "names", names: args.names, withCore: args.core };
  } else if (args.all) {
    args.selection = { kind: "all" };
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
