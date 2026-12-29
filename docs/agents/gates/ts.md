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

**The full gate is the whole sequence below, in order, in one foreground run.**
Stop on the first failed step — do not continue to later steps, do not call the
gate passed, and do not hand the turn to the user. Fix the cause and start the
gate again from step 1. A warning is a failure just like an error: increase no
threshold, allow no lint, silence no warning. Errors, warnings, lint
findings, and skipped steps all fail the gate. When the sequence exits 0, the
gate passed and every row can be marked passed.

| Step | Placeholder              | Meaning                          | Example                              |
| ---- | ------------------------ | -------------------------------- | ------------------------------------ |
| 1    | `<TEST_COMMAND>`         | Narrow test command for one file | `npm test -- <file>`                 |
| 2    | `<TYPECHECK_COMMAND>`    | Typecheck command                | `tsc --noEmit`                       |
| 3    | `<LINT_COMMAND>`         | Scoped lint command              | `npx oxlint --deny-warnings <paths>` |
| 4    | `<FORMAT_COMMAND>`       | Format command                   | `npx oxfmt --write <paths>`          |
| 5    | `<FORMAT_CHECK_COMMAND>` | Non-mutating format check        | `npx oxfmt --check <paths>`          |
| 6    | `<BUILD_COMMAND>`        | Build command, warning-free      | `npm run build`                      |

Put the whole sequence in one command/script that stops at the first failure.
This template replaces each `<...>` with its table command, fails on non-zero
exit, and also fails on warning/error output so a green exit code cannot hide a
warning:

```bash
set -euo pipefail
run_step() {
  local name="$1"; shift
  local log; log=$(mktemp)
  echo "==> $name"
  if ! "$@" 2>&1 | tee "$log"; then
    echo "gate FAILED at $name (non-zero exit)"; rm -f "$log"; exit 1
  fi
  if grep -Eiv '([0-9]+|no) warnings?\b' "$log" \
    | grep -Eiq '(^|[^[:alnum:]_])(warning|error)([[:space:]]*[:\[]| TS[0-9]+)|^\(!\)'; then
    echo "gate FAILED at $name (warning/error output)"; rm -f "$log"; exit 1
  fi
  rm -f "$log"
}
run_step test <TEST_COMMAND>
run_step typecheck <TYPECHECK_COMMAND>
run_step lint <LINT_COMMAND>
run_step format <FORMAT_COMMAND>
run_step format-check <FORMAT_CHECK_COMMAND>
run_step build <BUILD_COMMAND>
echo "full gate passed"
```

Configure each tool to fail on warnings where it has the option (for example
`oxlint --deny-warnings`, and throw from the bundler's `onwarn`). Run the whole
sequence yourself in the foreground and wait; only a watch mode, dev server, or
interactive command goes to the user in the footer. Never report "passed" from
partial output or a skipped step.
