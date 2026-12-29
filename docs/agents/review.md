# Review and merge policy

`skill://code-review-and-quality` is the independent pass over a diff. CI is the
mandatory reviewer: a change merges only after the checks are green. The gate is
per stack (`CLAUDE.md` → **Gates**): each stack's rule at
`.claude/rules/<stack>.md` carries that stack's full check set, a change passes
the gate of every stack it touches at zero errors and zero warnings, and CI
runs each declared stack's full suite. The agent runs the checks itself, in the
foreground, and waits for the result; only a long-running server or watch
process goes to the footer for the user. A warning fails the gate; fix its cause
rather than raising a threshold or allowing the lint. A review that finds no issues
does not replace the checks, and a green check does not replace the review.

## Review scope

Start with `git diff --stat`; read only changed files, the ticket's spec, and
the linked ADR ids, plus the ranges those files need. Do not read the whole
repository, re-read a file already in context, or re-run a check to confirm a
finding. One pass, one verdict; use the fixed eight-item todo checklist in
`code-review-and-quality` so every step has a concrete output. Keep findings in
the handoff while any is open. Once every finding is fixed and the full gate
passed, update the pull request's status comment to **Approved** in place —
`gh pr comment <n> --edit-last`, never a second comment — with the full-gate
checklist showing every step `- [x]` and its exit code, then ask the user for
merge approval.

## Full gate

The full gate is the touched stack's ordered sequence — narrow test, typecheck,
lint, format, non-mutating format check, build — run in one foreground command
that stops on the first failure (`set -e`/`&&` plus a warning/error scan; the
template is in `docs/agents/gates/ts.md`). A non-zero exit, a warning, or an
unimplemented step is a failure: fix the cause and rerun from step 1; never
call the gate passed on partial output and never hand the turn back while it is
unfinished. The **Approved** PR comment records the full gate plus one `- [x]`
row per step with its result; a missing or unchecked step row does not satisfy
the merge gate.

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
