---
paths:
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.js"
  - "**/*.jsx"
  - "**/*.mjs"
  - "**/*.cjs"
  - "**/package.json"
  - "**/tsconfig*.json"
---

# TypeScript / Node gate

Fill the table once per consumer and delete the rows the repo does not use. This
rule loads when a change touches these paths; run it only for that change, and
run another stack's rule too when its paths also match.

**The full gate is the whole sequence below, in order, in one gate script.**
Define it once as `<GATE_COMMAND>` (for example `npm run gate`) backed by
`docs/agents/gate-runner.mjs` and `gate.config.json`; the agent, CI, and release
call that command, never the steps directly. Stop on the first failed step — do
not continue to later steps, do not call the gate passed, and do not hand the
turn to the user. Fix the cause and start the gate again from step 1. A warning
is a failure just like an error: increase no threshold, allow no lint, silence
no warning. Errors, warnings, lint findings, skipped steps, and a step that
mutates the working tree all fail the gate. When the sequence exits 0, the gate
passed and every row can be marked passed.

| Step | Placeholder              | Meaning                          | Example                              |
| ---- | ------------------------ | -------------------------------- | ------------------------------------ |
| 1    | `<TEST_COMMAND>`         | Narrow test command for one file | `npm test -- <file>`                 |
| 2    | `<TYPECHECK_COMMAND>`    | Typecheck command                | `tsc --noEmit`                       |
| 3    | `<LINT_COMMAND>`         | Scoped lint command              | `npx oxlint --deny-warnings <paths>` |
| 4    | `<FORMAT_COMMAND>`       | Format command                   | `npx oxfmt --write <paths>`          |
| 5    | `<FORMAT_CHECK_COMMAND>` | Non-mutating format check        | `npx oxfmt --check <paths>`          |
| 6    | `<BUILD_COMMAND>`        | Build command, warning-free      | `npm run build`                      |

Put the whole sequence in one gate script that stops at the first failure,
scans each step's output for warnings/errors, logs to
`<git-dir>/agent-cycle-gate-<stack>.log`, and writes a passed stamp at
`<git-dir>/agent-cycle-gate-<stack>.json` keyed by HEAD + worktree digest + step
list. `docs/agents/gate-runner.mjs` implements this; declare the ordered steps in
`gate.config.json` and wire one command in `package.json`:

```json
{
  "ts": {
    "test": "bun run test",
    "typecheck": "bun run typecheck",
    "lint": "bun run lint --deny-warnings",
    "format": "bun run format",
    "format-check": "bun run format:check",
    "build": "bun run build"
  }
}
```

```json
"scripts": {
  "gate": "node docs/agents/gate-runner.mjs --stack ts --config gate.config.json"
}
```

A passing stamp is reused without rerunning while HEAD, the worktree digest,
and the step list still match (`docs/agents/review.md` → **Once per HEAD**). In
Verify the agent may start `<GATE_COMMAND>` in the background before reading the
diff and must collect it before the verdict; every other finite command runs in
the foreground and waits.

Configure each tool to fail on warnings where it has the option (for example
`oxlint --deny-warnings`, and throw from the bundler's `onwarn`). The runner
also fails a step on warning/error output so a green exit code cannot hide one.
Run the whole sequence yourself and wait; only the Verify gate run uses the
background exception, and only a watch mode, dev server, or interactive command
goes to the user in the footer. Never report "passed" from partial output or a
skipped step.
