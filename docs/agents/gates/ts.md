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
run another stack's rule too when its paths also match. The gate passes only at
zero errors and zero warnings, build included; a warning fails it, so fix the
cause rather than raising a threshold or allowing a lint.

| Placeholder              | Meaning                          | Example                              |
| ------------------------ | -------------------------------- | ------------------------------------ |
| `<TEST_COMMAND>`         | Narrow test command for one file | `npm test -- <file>`                 |
| `<TYPECHECK_COMMAND>`    | Typecheck command                | `tsc --noEmit`                       |
| `<LINT_COMMAND>`         | Scoped lint command              | `npx oxlint --deny-warnings <paths>` |
| `<FORMAT_COMMAND>`       | Format command                   | `npx oxfmt --write <paths>`          |
| `<FORMAT_CHECK_COMMAND>` | Non-mutating format check        | `npx oxfmt --check <paths>`          |
| `<BUILD_COMMAND>`        | Build command, warning-free      | `npm run build`                      |
