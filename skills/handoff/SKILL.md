---
name: handoff
description: Write or continue the one-per-ticket handoff that makes every agent turn resumable.
disable-model-invocation: true
---

# Handoff

The canonical writer of the handoff file. `CLAUDE.md` sets the contract; this skill adds the file naming, the exact procedure, and the stage-boundary format. The main agent keeps the file current before every reply and always writes the full handoff at a stage boundary, even when the next phase continues in the same context. This file is not the user-facing footer: every reply also ends with `CLAUDE.md` → **Footer command — every reply** (`**You run:** <exact command>` or `none`), where long or blocking commands go for the user to run.

Until the branch names a ticket, the file is `$TMPDIR/<repo>-handoff.md`, `<repo>` the repository directory name. Once it does, the file is `$TMPDIR/<ticket>-handoff.md` (`/tmp` when `TMPDIR` is unset), `<ticket>` the `<PREFIX>-<n>` in the branch name, and the repo file is deleted. One file per ticket (one per repo before the ticket), rewritten on a state-changing turn and at every boundary — never one per step.

## Turn handoff

- **Format** — the compact fields in `CLAUDE.md` → **Context and handoffs** item 3, at most 12 lines and about 150 tokens. Derive ticket, branch, files, and suggested skills; do not add fields.
- **Trigger** — the turn changed files, `HEAD`, the active todo, the next step, the failing test, or a risk. A pure question or read that changes none of these leaves the file as-is and still current; say so instead of rewriting.
- **Before every reply** — confirm the visible todo list matches reality: each finished item is `done`, the current item is `in_progress`, and nothing is left stale while work continues. Update it before composing the reply; no background work may be running.
- **Cost** — build it from state already in context. Do not re-read the handoff, ticket, plan, or diff to write it; do not paste it into the reply; never append a history.
- **Message** — one line: the handoff is current at the path, so the user can continue here or start a fresh session from it.

## Stage handoff

At a stage boundary, write the full format, at most 40 lines, in order:

- **Phase** — the phase that just finished and the one that starts; mirror the active todo.
- **Ticket** — the tracker ticket URL, or `none` before the ticket exists.
- **Branch** — `git rev-parse --abbrev-ref HEAD`.
- **HEAD** — `git rev-parse HEAD`; the next phase compares this.
- **What landed** — one line per behavior, not per file.
- **Next step** — the first unticked acceptance criterion and its seam; the work ticket, parent Spec page, and remaining criteria stay on the tracker.
- **Next command** — one short finite command the fresh session runs first, or `none`; if the only next step is long, interactive, or waiting, record the exact command as a user-run footer handoff instead of an agent-run command.
- **Failing test or repro** — the command and its current result, or `none`.
- **Files touched** — the paths the next phase will see in `git diff`.
- **Open risks** — what may break, and why it is not yet fixed.
- **Invariants** — the repo rules this phase must keep (subject scope, soft deletes, no `console.log`).
- **Suggested skills** — `tdd` for Build, `code-review-and-quality` for Verify, `handoff` for Reset.

Reference plans, ADRs, and issues by path or URL. Never restate them. Redact secrets, tokens, and personal data.

## Subagents

A delegated agent never writes the ticket or repo file; parallel slices would clobber it. Its final message ends with a `## Handoff` block on the compact fields, at most 12 lines; the parent folds it in before its next reply. No work, nothing merged.

## Start

Read the branch, then the handoff file above; absent means start immediately, without a summary. In Build and Verify, read the work ticket the handoff names and its parent Spec page when linked once through the tracker adapter — `What to build` and `Acceptance criteria` are the contract, and the spec carries the decisions and out of scope. Print the active todo stage, mark that item `in_progress`, and compare the handoff's **HEAD** with `git rev-parse HEAD`: equal runs **Next command** only if it is short and finite; different means read `git diff --stat <handoff-head>..HEAD` and only the files that change the next command. A long, interactive, or waiting **Next command** is never run: put it in the user footer per `CLAUDE.md` → **Footer command — every reply**. Re-read only the acceptance criterion that is due; never read the previous transcript or re-derive the plan.

## Finish

At a stage boundary, overwrite the same file with the full **Stage handoff** after the phase's checks pass. Never commit it: it lives in the temp directory, not the repo. Say the handoff is current and that the next phase starts in a fresh session from that file; when the host cannot start one, say so and continue here. Close the completed todo item before the next begins; the handoff's active todo matches the printed list, with no background task still running. When a PR is open and green, write **Next command** as `gh pr checks <n>` and record the review verdict. Once every finding is fixed, the review updates the PR status comment to **Approved** and asks the user for merge approval in one form; until the explicit yes, the handoff keeps `gh pr checks <n>`, and after it the next command is the merge. The push, create, and merge gates are `CLAUDE.md` → **Pull requests**; do not put a gated command in the handoff until the user approves it.
