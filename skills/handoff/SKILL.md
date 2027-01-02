---
name: handoff
description: Write or continue the one-per-ticket handoff that makes every agent turn resumable.
disable-model-invocation: true
---

# Handoff

The canonical writer of the handoff file. `CLAUDE.md` sets the contract; this skill adds the file naming, procedure, and stage-boundary format. Write the full handoff at every stage boundary; keep a compact one current on state-changing turns. The file is not the reply footer (`CLAUDE.md` → **Footer command — every reply**).

Until the branch names a ticket, the file is `$TMPDIR/<repo>-handoff.md`, `<repo>` the repository directory name. Once it does, the file is `$TMPDIR/<ticket>-handoff.md` (`/tmp` when `TMPDIR` is unset), `<ticket>` the `<PREFIX>-<n>` in the branch name, and the repo file is deleted. One file per ticket (one per repo before the ticket), rewritten on a state-changing turn and at every boundary — never one per step. Delete it when the ticket merges and closes.

## Turn handoff

- **Format** — the compact fields in `CLAUDE.md` → **Context and handoffs** item 3, at most 12 lines, about 150 tokens. Derive ticket, branch, files, and suggested skills; include `Criteria` as `<ticked>/<total> ticked; open: <ids or none>` while Verify is open so a fresh session knows what remains, without restating every criterion.
- **Trigger** — the turn changed files, `HEAD`, the active todo, the next step, the failing test, or a risk. A pure question or read leaves the file as-is and current.
- **Cost** — build it from state already in context. Do not re-read the handoff, ticket, plan, or diff to write it; do not paste it into the reply; never append a history.
- **Message** — one short line when the file changed or the phase is a boundary; omit it on routine work inside a stage.

## Stage handoff

At a stage boundary, write the full format, at most 40 lines, in order:

- **Phase** — the phase that just finished and the one that starts; mirror the active todo.
- **Ticket** — the tracker ticket URL, or `none` before the ticket exists.
- **Branch** — `git rev-parse --abbrev-ref HEAD`.
- **HEAD** — `git rev-parse HEAD`; the next phase compares this.
- **What landed** — one line per behavior, not per file.
- **Acceptance criteria** — the work ticket's acceptance criteria verbatim, one line per checkbox, so Verify reviews without fetching the ticket first.
- **Out of scope** — the spec's out-of-scope section verbatim (or `none`), so Verify can check narrowed scope without fetching the spec first.
- **Next step** — the first unticked acceptance criterion and its seam; the work ticket stays on the tracker, the local spec file stays under `docs/planning/<effort-slug>/spec.md`, and both keep the remaining criteria.
- **Next command** — one command the next session runs first, or `none`; a server or interactive command goes to the user footer instead.
- **Failing test or repro** — the command and its current result, or `none`.
- **Files touched** — the paths the next phase will see in `git diff`.
- **Open risks** — what may break, and why it is not yet fixed.
- **Invariants** — the repo rules this phase must keep (subject scope, soft deletes, no `console.log`).
- **Suggested skills** — only when the next stage needs one (`tdd` for Build, `code-review-and-quality` for Verify).

Reference plans, ADRs, and issues by path or URL. Never restate them, except the acceptance criteria and out-of-scope lines Verify needs to review the diff without tracker fetches. Redact secrets, tokens, and personal data.

## Subagents

A delegated agent never writes the ticket or repo file; parallel slices would clobber it. Its final message ends with a `## Handoff` block on the compact fields, at most 12 lines; the parent folds it in before its next reply.

## Start

Read the branch, then the handoff file above if it exists; absent means start immediately, without a summary. Continue from **Next command** when its **HEAD** equals `git rev-parse HEAD`; a mismatch means read `git diff --stat <handoff-head>..HEAD` and only the files that change the next command. In Build, read the work ticket once through the tracker adapter and the local spec file its `## Parent` names if they are not already in context. In Verify, use the handoff's **Acceptance criteria** and **Out of scope**; fetch the ticket or read the spec file only when the handoff lacks them or in the single adapter pass that ticks criteria and posts the Approved comment. Read ADRs only for paths in the diff. Never replay the transcript, re-derive the plan, or re-run green checks; re-read only the acceptance criterion that is due.

## Finish

After the phase's checks pass, overwrite the file with the full **Stage handoff**. Never commit it: it lives in the temp directory, not the repo. Close the completed todo item before the next begins. The gate stamp lives in `<git-dir>/agent-cycle-gate-<stack>.json`; do not copy it into the handoff — the gate script reuses it automatically when HEAD, worktree digest, and steps match. When a PR is open and green, put `gh pr checks <n>` in **Next command** and record the review verdict. Once every finding is fixed, the review updates the PR status comment to **Approved** and asks the user for merge approval; until the explicit yes, keep `gh pr checks <n>` as the next command.
