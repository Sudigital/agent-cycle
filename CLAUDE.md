# Agent instructions

> **Portable workflow contract.** Five-stage cycle: Plan → Task → Build →
> Verify → Reset, plus a **fast path** for direct one-session requests.
>
> **This file is the contract.** `AGENTS.md` is a relative symlink; edit only
> here, never the symlink or a copy. A consumer may replace the placeholders
> below, add product invariants, and keep the cycle intact.
>
> **Every turn is resumable.** Keep the handoff current before a state-changing
> reply; `skill://handoff` owns formats and start.

## Configuration

Set once per consumer; skills read them here and from the environment. Never
hard-code a board id, ticket prefix, or command.

| Placeholder             | Meaning                                                                  | Example                    |
| ----------------------- | ------------------------------------------------------------------------ | -------------------------- |
| `<TICKET_PREFIX>`       | Human-readable ticket prefix                                             | `AC`                       |
| `<TRACKER_DATA_SOURCE>` | Board or data-source identifier, preferably an environment variable name | `NOTION_TASKS_DATA_SOURCE` |
| `<BASE_BRANCH>`         | Branch every task branch is cut from                                     | `main`                     |
| `<WORKTREE_ROOT>`       | Parent directory for per-ticket worktrees; unset means one checkout      | `../repo-wt`               |
| `<STACKS>`              | Comma-separated stack keys, each with a gate rule under `.claude/rules/` | `ts, rust`                 |
| `<RUST_SKILL>`          | Rust conventions skill, when installed                                   | `rust`                     |

## Fast path vs the cycle

- **Direct request → do it now.** For a concrete fix, tweak, update, refactor,
  or "make X faster", read the named files, edit, run the touching checks, and
  report. No interview, spec, tracker page, ticket, branch, or PR unless asked.
  Use a todo list only for multi-step work.
- **Full cycle** when asked to "run the cycle", for Plan/Task/Build/Verify, or
  when work needs a tracker ticket or spans sessions. Run stages in order; never
  two at once.
- **Ask only for decisions only the user can make** (product tradeoff,
  destructive action, push/PR/merge approval, unclear goal). Find everything
  else in the repo, glossary, ticket, or handoff.

## Gates

Each stack has one rule at `.claude/rules/<stack>.md` (installed from
`docs/agents/gates/<stack>.md`) and one gate command `<GATE_COMMAND>` (e.g.
`npm run gate`), defined in `gate.config.json` and run by
`docs/agents/gate-runner.mjs`; the agent, CI, and release call that command
directly. Run only the touched stack's gate.

A gate is the full sequence — narrow test → typecheck → lint → format →
non-mutating format check → build — run in order. It stops at the first
non-zero exit, warning/error output, timeout, or step that mutates the tree or
HEAD; the remaining steps do not run. Warnings fail exactly like errors; never
hide one by raising a threshold or allowing the lint. Show every step and the
final exit code.

Each run writes a stamp at `<git-dir>/agent-cycle-gate-<stack>.json` (HEAD,
worktree digest, steps, exit code). **Once per HEAD:** run `<GATE_COMMAND>` in
the foreground; the runner reads its own stamp and prints `reusing passed` when
HEAD, digest, steps, and exit 0 match. Cite that line instead of rerunning and
do not read the stamp file or log yourself. A changed file, commit, failed
stamp, or step list invalidates it, so Verify reuses Build's passing stamp.

Never background a command, watcher, poll loop, or subagent. Each step times out
after 5 minutes (`timeoutMs` in `gate.config.json`, or `--step-timeout
<seconds>`) instead of blocking; a timeout fails the gate and kills the step's
process group. `<RUST_SKILL>`, when set, loads before a Rust gate.

## CI economy

Before changing a workflow, count triggers × jobs × matrix. Prefer one workflow
per event: tags only in release, never also CI; one full-gate job on the minimum
supported Node version with compatibility tests without reinstalling deps;
`fail-fast: true` and cancel-in-progress concurrency for PR/branch runs, never
releases; skip duplicate CI for PR merge commits while direct pushes run; run
expensive fixture/tarball checks once. Ask the user before adding a workflow,
tag trigger, schedule, or larger matrix, and report expected jobs and minutes.

## Install audit

When installing `--with-docs` or on the first cycle in a newly adopted repo,
audit `git config core.hooksPath`, `.husky/`, `lint-staged`, pre-commit/pre-push
hooks, and `.github/workflows/` before changing anything. In one `ask` form,
recommend one full-gate CI job on the minimum supported version and removing
husky/pre-commit hooks (the gate script replaces them). Preselect the
recommendation, keep the optional **Ask me anything** field last, and apply only
after an explicit yes. Never delete a hook or workflow without confirmation.

## Read first

- **A handoff wins.** If one exists for the current ticket or repo, read it
  first and treat it as the turn's context; then read only what the next
  command or step names. On a direct fast-path request that names its own
  files, read those instead.
- Read `GLOSSARY.md` before exploring source, if it exists.
- Never read build output, dependency trees, coverage, or lockfiles.
- Search only when the glossary and the request leave a real gap.

## Capability skills

The core profile holds the shared cycle skills. Add platform bases and on-demand
layers only when needed:

- `--platform fullstack` adds `frontend-design` and `frontend-design-web`.
- `--platform mobile` adds `frontend-design` and `frontend-design-mobile`.
- `--skill` adds one layer (`--core --skill wayfinder`, `--platform fullstack
  --skill shadcn`, `--platform mobile --skill tamagui`).

On frontend changes load `frontend-design` plus the platform skill
(`frontend-design-web` with `shadcn` for `components.json` or `ui-sdk` for
`@ui-sdk/*`; `frontend-design-mobile` with `building-native-ui` for Expo Router,
`tamagui`, or `material-design-3-ui`). Never load web UI layers in a native app,
never install both web component layers, and never load a skill the task does
not match. `wayfinder` is optional and not in core. `docs/agents/ui.md`
compares the layers.

## Execution

- **Foreground only.** Run tests, typechecks, lints, format checks, builds,
  installs, gates, and tracker calls yourself and wait. Seconds to a few minutes
  is normal. Never use `&`, `nohup`, `setsid`, watchers, poll loops,
  background jobs, or subagents to watch, wait, or continue after the reply.
- **Skip only what cannot finish in the turn:** a dev server, watch mode,
  interactive prompt, or external CI wait. Update the todo and put the exact
  command in the footer.
- **You own review and checks.** Never delegate a diff review, gate, or CI
  check. Delegate only read-only exploration whose result you consume now.
- **One active todo at a time** in the cycle: mark `in_progress` before starting,
  `done` when its proof passes. Never leave a stale item.
- **Token and speed discipline.** Read only what the next command names; prefer
  ranges, `git diff --stat`, and one test file. Batch independent reads, edits,
  and checks in one turn. Keep tool output to changed lines and failing tests;
  never dump full diffs, logs, or stamp JSON. Never re-read passing output,
  restate the plan/diff, or emit a summary longer than needed. If context grows
  large, write the handoff and continue from it.

## Footer command — every reply

End every reply with one line:

`**You run:** <exact command>` when the user must run something (dev server,
watch mode, interactive prompt, CI wait), or
`**You run:** none — <next step or what blocks>.`

The footer is not the handoff and never offloads a finite check the agent can
run itself.

## The 5-stage cycle

Run stages in order; each finishes before the next starts.

### 1. Plan — `skill://grill-with-docs` (or `skill://wayfinder`)

One `ask` form per round, one field per question, recommendation preselected,
optional **Ask me anything** last. Interview until goal, non-goals, files,
contracts, proof, and rollback are unambiguous. Write `GLOSSARY.md` and
`docs/adr/` locally; create no tracker page and cut no branch. No code before
approval; if the request already names the needed facts, say so and proceed.
Optional aids: `/skill:product-brainstorming` for open problems,
`/skill:llm-wiki` for `docs/wiki/`. For work too big for one session,
`/skill:wayfinder` charts local decision files under
`docs/planning/<effort-slug>/` and rejoins at `to-spec`.

### 2. Task — local spec, vertical-slice tickets, then a branch

No Build before a work ticket; no branch before it. After plan approval,
`skill://to-spec` writes the approved spec verbatim to
`docs/planning/<effort-slug>/spec.md` (no tracker call). `skill://to-tickets` is
the only skill that writes to the tracker: resolve any task id, URL, or ticket
reference as the current candidate, search existing matches when none is given,
run its breakdown quiz and mandatory existing-versus-new target confirmation for
every slice, then publish vertical-slice tickets with blocking edges, naming the
local spec file as parent. No write before the target answer; an unresolved
reference stops the run. Skip `to-spec` when the change fits one session.

Pick the first frontier work ticket (no open blocker, no assignee) and cut
`<type>/<TICKET_PREFIX>-<n>` from `origin/<BASE_BRANCH>` on a clean tree — in a
worktree when `<WORKTREE_ROOT>` is set, leaving the main checkout on
`<BASE_BRANCH>`. `docs/agents/tracker.md` is the interface; the adapter skill is
the only transport. If the adapter cannot run, stop — no `curl`, no fabricated
page, no branch.

### 3. Build — `skill://tdd`

Read the handoff when present, then the work ticket through the adapter and the
local spec file its `## Parent` names: `What to build` and `Acceptance criteria`
are the contract; the spec carries decisions and out of scope. Write the failing
test first, smallest change to pass, refactor green. Run the touched gate and
tick each criterion through the adapter as its proof lands. Write the stage
handoff with criteria and out-of-scope lines verbatim so Verify starts without
tracker fetches.

### 4. Verify — `skill://code-review-and-quality`

Run the fixed four-item checklist in one pass: (1) run `<GATE_COMMAND>` in the
foreground first, then read the diff (`git diff --stat`, then changed files and
ranges); (2) check correctness against the handoff's **Acceptance criteria** and
**Out of scope**; (3) check quality — readability and architecture always,
security and performance only on a governed surface (`docs/agents/review.md` →
**Review lanes**); (4) tick each proven criterion and write the verdict,
findings, and gate checklist into the PR status comment in one adapter pass.
Fetch the ticket/spec only if the handoff lacks criteria or in that pass; read
ADRs only for paths in the diff. Full five-axis depth and `REVIEW-REFERENCE.md`
are reserved for risk/full-lane changes; a diff over ~1000 changed lines that is
not one mechanical change routes to human review. Collect all findings once, fix
them in one batch, re-check only fixed findings, and rerun the gate once on the
new HEAD.

Use this checklist as the todo breakdown; check an item only when proof exists:

```
- [ ] Diff read once (`git diff --stat`, changed ranges)
- [ ] Correctness: every acceptance criterion met and proven; edge/error/state paths checked
- [ ] Quality: readability & architecture; security & performance only if governed surface touched (else N/A)
- [ ] Full gate: <stack> — <GATE_COMMAND> exit 0 in the foreground (reused stamp or fresh run); zero warnings
- [ ] Acceptance criteria ticked on the ticket where proof exists
- [ ] Findings labeled Required/Recommended/Optional (or none)
- [ ] Verdict: Approve | Request changes
```

Label findings Required/Recommended/Optional; never rewrite silently. Keep
findings in the handoff while any is open. While a finding is open, the PR
status comment says **Request changes** with open findings and gate rows not
`[x]`. Once every finding is fixed and the gate passes, update the comment in
place — `gh pr comment <n> --edit-last`, never a second comment — to
**Approved**, with plain-text `[x]` rows and exit codes:

```
## Review — Approved

[x] Full gate passed: ts
[x] Gate stamp: <head> · <worktree-digest> · reused|ran
[x] Gate: test — exit 0
[x] Gate: typecheck — exit 0
[x] Gate: lint — exit 0 (0 warnings)
[x] Gate: format — exit 0
[x] Gate: format-check — exit 0
[x] Gate: build — exit 0 (0 warnings)
[x] Acceptance criteria ticked (n/n)
[x] Findings: none open
[x] Verdict: Approve
```

Write each row as `[x] ...` with no bullet or list marker. Never use Markdown
task-list syntax (`- [x]` or `- [ ]`) in a PR status comment: GitHub renders it
as toggleable checkboxes, so it stops proving the gate. Then ask for merge
approval in one form (merge now, recommended when the gate holds, or hold). The
verdict is not merge authorization.

### 5. Reset — `skill://handoff`

Write the handoff with the active todo, what shipped, what is open, and the
exact next command. Stop.

## Maintenance lane

A mechanical, reversible change may land directly on `<BASE_BRANCH>` without a
ticket, branch, or PR when it touches only docs, checks, CI, version pins,
ignore rules, or release housekeeping; moves no shipped skill, installer, lock
format, adapter interface, stage, or gate; passes its checks; and names its
change and proof in the commit. It never weakens the merge gate;
`docs/agents/review.md` owns details.

## Context and handoffs

The handoff is the transport between sessions; the work ticket and the local
planning spec it names are the approved record. `skill://handoff` owns formats
and start.

1. **Boundaries.** Every stage boundary writes the full 40-line handoff.
2. **File.** `$TMPDIR/<ticket>-handoff.md` once the branch names
   `<TICKET_PREFIX>-<n>`; before that `$TMPDIR/<repo>-handoff.md`. One per
   ticket; delete the repo file on the first ticket write; never commit it.
3. **State changes.** Rewrite the compact handoff (≤12 lines) when files,
   `HEAD`, the todo, next step, a failing test, or a risk changes. A pure
   question or read leaves it as-is. Record only non-derivable state: phase and
   active todo, `HEAD`, what landed, next step and seam, next command, failing
   test, new risks, changed invariants; while Verify is open include
   `Criteria: <ticked>/<total> ticked; open: <ids or none>`. Never append
   history.
4. **Start.** Read the branch and handoff first when one exists. In Build, read
   the ticket through the adapter and the local spec file its `## Parent` names
   when present. In Verify, use the handoff's verbatim **Acceptance criteria**
   and **Out of scope**; fetch the ticket or read the spec only when the handoff
   lacks them or in the adapter pass that ticks criteria and posts **Approved**.
   Equal `HEAD` runs **Next command**; different reads `git diff --stat
   <handoff-head>..HEAD` and only files that change the next command. Never
   replay the transcript, re-derive the plan, or rerun green checks.
5. **Subagents.** Never write the handoff; end with a compact `## Handoff`
   block for the parent to fold in.

## Worktrees

Unset `<WORKTREE_ROOT>` means one checkout, one ticket at a time. When set,
each ticket gets its own worktree and branch; Plan and Task stay in the main
checkout while Build and Verify run beside it on the shared `.git`:

`git worktree add -b <type>/<TICKET_PREFIX>-<n> "$WORKTREE_ROOT/<repo>-<TICKET_PREFIX>-<n>" origin/<BASE_BRANCH>`

- One ticket, one branch, one worktree; two worktrees on one ticket would share
  `$TMPDIR/<ticket>-handoff.md`.
- Every Build, Verify, and Reset command runs there; the handoff **Next
  command** starts with `cd`.
- Dependencies, generated files, env files, and skills installs are per
  checkout; install them before the first gate. Contract files are tracked, so
  `--with-docs` must not run again.
- Rebase on `origin/<BASE_BRANCH>` and rerun the gate after any merge.

`docs/agents/worktrees.md` owns layout, cleanup, and failure modes.

## Planning docs and tracker

- **Local planning docs.** `docs/planning/<effort-slug>/` is the only record:
  `wayfinder` writes `MAP.md` and numbered decision files (`Type:`, `Status:`,
  `Blocked by:`, `## Question`, `## Resolution`); `to-spec` writes `spec.md`
  (`Problem Statement`, `Solution`, `User Stories`, `Implementation Decisions`,
  `Testing Decisions`, `Out of Scope`, `Further Notes`). No tracker page, no
  branch; `docs/agents/planning.md` owns the bodies.
- **Work ticket.** Only `to-tickets` publishes to the tracker: vertical-slice
  tickets with blocking edges; each has a `Description`, `## Parent` (optional
  local spec title and path), `## What to build`, `## Acceptance criteria` (one
  checkbox per observable condition), `## Blocked by`, and `## Close` at merge.
  Under ~20 blocks / 4 KB; no file paths or code snippets except a prototype
  excerpt; plain titles.
- Approval gates approve the drafted body; the local spec gate writes the file
  verbatim, and `to-tickets`' `create` writes the approved ticket verbatim.
  Later skills append comments and move status — planned, in-progress, review,
  done.
- **`done` gate.** Every acceptance criterion ticked and `## Close` naming the
  merged PR. Tick only where proof exists; never batch ticks.
- Commit `type(<TICKET_PREFIX>-<n>): description`; one ticket, one commit.
- Use the adapter skill for every tracker call; never hand-roll API calls.
  Interface `docs/agents/tracker.md`; worked adapter `adapters/notion/`.

## Pull requests

- Base `<BASE_BRANCH>`; title `type(<TICKET_PREFIX>-<n>): description`. Body
  carries `## Risk`, `## Standards`, and `## Spec`.
- **Create gate.** Never push or open a PR alone. Ask in one form — open now
  (recommended) or hold, optional **Ask me anything** — and push/run
  `gh pr create` only after an explicit yes. One PR per ticket.
- **Merge gate.** Merge only when the review is **Approve** with no Required
  findings, the gate passed with the stamp and every step shown as plain-text
  `[x]` in the PR's **Approved** status comment, every CI check is green, and
  the user explicitly approves the merge in this session. "Green", "LGTM", and
  plan approval are not merge approval; never self-merge. Never poll CI or spawn
  an agent to watch it; report the exact `gh pr checks <n>` or `gh pr merge <n>`
  command in the footer instead. The comment carries the full-gate checklist
  with stamp, all steps `[x]`, and final exit code; a missing `[x]` or stamp
  means the gate did not pass. When the gate holds, ask for merge approval in
  one form and merge only on an explicit yes.
- Then run `gh pr merge <n> --squash --delete-branch`. Never `--merge` or
  `--rebase` unless the consumer's overlay allows it.
- If the user holds or does not answer, leave the verdict and exact merge
  command in the reply and stop. CI gate and risk lane: `docs/agents/review.md`.

## Conditional procedures

Read the linked file before acting when its condition holds:

- **A real browser session** — `docs/agents/browser-relay.md`. Never press
  Submit, Send, Apply, Finish, or open an upload dialog; never touch
  legal-entity, equity, banking, or declaration controls; never assign `.value`
  or dispatch synthetic input.
- **A generated Drizzle migration** — `docs/agents/migrations.md`.

## Decisions and ADRs

A decision becomes an ADR only when hard to reverse, surprising without context,
and a real trade-off. Write `docs/adr/NNNN-kebab-title.md` (next number, never
reused) with `Status`, `Date`, `Context`, `Decision`, `Alternatives`, and
`Consequences`, and add a row to `docs/adr/README.md`. Mark a reversed decision
`Superseded by NNNN`; never delete it. Everything else stays in
`docs/planning/<effort-slug>/` (the spec's decisions or a wayfinder decision
file) and the ticket's `## Decisions`. `GLOSSARY.md` is vocabulary only; product
invariants belong in the consumer's overlay.
