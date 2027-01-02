# Review and merge policy

`skill://code-review-and-quality` is the independent pass over a diff. The
stack's gate script is the mandatory check: a change merges only after the gate
passes. The gate is per stack (`CLAUDE.md` → **Gates**): each stack's rule at
`.claude/rules/<stack>.md` carries that stack's full check set and its one
`<GATE_COMMAND>`, a change passes the gate of every stack it touches at zero
errors and zero warnings, and CI runs each declared stack's gate command. The
agent runs the script itself in the foreground and waits for the result (the
runner prints `reusing passed` when a matching stamp exists). Never background
it. Only a long-running server or watch process goes to the footer for the
user. A warning fails the gate; fix its cause rather than raising a threshold or
allowing the lint. A review that finds no issues does not replace the checks,
and a green check does not replace the review.

## Review scope

Start with `git diff --stat`; read only changed files and the ranges those files
need. Use the Build handoff's verbatim **Acceptance criteria** and **Out of
scope** as the review contract; fetch the work ticket through the adapter and
read the local spec file its `## Parent` names only when the handoff lacks them
or in the one pass that ticks criteria and posts the Approved comment. Read ADRs
only for paths in the diff. Do not
read the whole repository, re-read a file already in context, or re-run a check
to confirm a finding. One pass, one verdict; use the fixed four-item todo
checklist in `code-review-and-quality` so every step has a concrete output.
Keep findings in the handoff while any is open. Running `<GATE_COMMAND>` reuses
a matching Build stamp; do not read the stamp or log yourself. Collect all
findings once, fix them in one batch, re-check only the fixed findings, and
rerun the gate once on the new HEAD. When every finding is fixed and the full
gate passed, update the pull request's status comment to **Approved** in place —
`gh pr comment <n> --edit-last`, never a second comment —
with the full-gate checklist showing the gate stamp and every step as plain-text
`[x]` (never a Markdown task-list checkbox) and its exit code, then ask the user
for merge approval.

## Review lanes

- **Compact (default)** — the four-item checklist: diff read once, correctness
  against the handoff acceptance criteria, readability and architecture always,
  security and performance only when the diff touches input boundaries, auth,
  SQL, dependencies, sync/async work, loops/fetching, or hot paths (otherwise one
  `Security/performance: N/A` line). Do not read `REVIEW-REFERENCE.md`. Covers
  docs, copy, tests, scripts, refactors, and small features.
- **Full** — only for risk-lane changes (migrations/schema, auth/permissions,
  payments/webhooks, deploy/key handling, public contracts such as APIs, events,
  or file formats), a diff over ~1000 changed lines, or a disputed finding. Run
  all five axes and read `REVIEW-REFERENCE.md` **The Review Checklist**; a
  risk-lane change also gets the human second pair of eyes from **Risk lane**.
- **Route to human** — a diff over ~1000 changed lines that is not a single
  mechanical change (rename/delete/generated) is split or routed to a human
  rather than expanding agent review time; stop the agent pass at that size
  boundary.

## Full gate

The full gate is the touched stack's ordered sequence — narrow test, typecheck,
lint, format, non-mutating format check, build — defined once in the stack's
gate script (`<GATE_COMMAND>`, e.g. `npm run gate`, backed by
`docs/agents/gate-runner.mjs` and `gate.config.json`) and invoked by the agent,
CI, and release. The runner stops on the first non-zero exit or warning/error
output, logs each step, and writes a stamp at
`<git-dir>/agent-cycle-gate-<stack>.json` with the HEAD, worktree digest, step
list, and exit code. A non-zero exit, a warning, a step that mutates the
working tree or changes HEAD, or an unimplemented step is a failure: fix the
cause and rerun from step 1; never call the gate passed on partial output and
never hand the turn back while it is unfinished.

**Once per HEAD.** Run `<GATE_COMMAND>`; the runner reads its stamp and prints
`reusing passed` with HEAD and worktree digest when HEAD, worktree digest, step
list, and exit 0 match the current checkout — cite that line instead of
rerunning the steps. A changed file, new commit, failed stamp, or changed step
invalidates it. This is what lets Verify reuse Build's passing gate without
running or reading the stamp file itself.

**No background jobs.** Run the gate in the foreground and wait for it. Each
step has a timeout (default 5 minutes, `timeoutMs` in `gate.config.json` or
`--step-timeout <seconds>`), so a hung step fails with `timed out` instead of
blocking. Never background a command, watcher, poll loop, or subagent.

The **Approved** PR comment records the gate command, the stamp HEAD and
worktree digest, whether it was reused or run, and one plain-text `[x]` row per
step with its exit code; a missing step row, a row without `[x]`, or a missing
stamp does not satisfy the merge gate. Write `[x]` with no bullet or list marker
so GitHub does not render an interactive task-list checkbox.

## Risk lane

A human gives the second pair of eyes when a change is hard to reverse: database
migrations and schema, auth and permissions, payments and webhooks, deploy and
key handling, and public contracts (APIs, events, file formats). Everything else
may merge after the checks are green and the review findings are closed.

## Maintenance lane

A change confined to docs, checks, CI, version pins, ignore rules, or release
housekeeping may land directly on the base branch with no ticket or pull request.
It still needs the full checks green and a `git diff` self-review. Shipped
skills, the installer, adapters, the lock format, and the cycle's stages and
gates stay on the five-stage path. On GitHub the base branch is protected:
pull requests require the CI checks, and repository admins may bypass the
ruleset for this lane.

## Pull request gate

The agent never pushes the task branch or opens a pull request on its own. It
asks in one form — open it now or hold, plus the optional **Ask me anything**
field — and runs `git push` and `gh pr create` only after an explicit yes. One
pull request per ticket.

## Merge gate

A green suite and an approving review are necessary, not sufficient. Merge only
when `code-review-and-quality` returns **Approve** with no Required findings,
every check is green, and the user explicitly approves the merge in the session.
When the gate holds, the agent asks for merge approval in one form — merge now,
recommended, or hold — plus the optional **Ask me anything** field, and merges
only on an explicit yes. The user decides. Never self-merge, and never treat a
plan approval or a green check as merge approval.

## Generated artefacts

Mark generated files in `.gitattributes` (`-diff linguist-generated`) and review
the count, not the file. Migration SQL stays in scope: a generated down-migration
can drop data. A snapshot nobody reads is not a review.

## After merge

Smoke the changed surface where one exists. If it fails, revert first and
diagnose after; a broken integration branch blocks every other change.
