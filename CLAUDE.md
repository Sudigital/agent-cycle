# Agent instructions

> **Portable workflow contract.** Five-stage cycle: Plan → Task → Build →
> Verify → Reset.
>
> **This file is the contract.** `AGENTS.md` is a relative symlink; edit only
> here, never the symlink or a copy. A consumer may replace the placeholders
> below, add product invariants, and keep the cycle intact.
>
> **Every turn is resumable.** The handoff is current before every reply;
> `skill://handoff` owns its formats and start procedure.

## Configuration

Set these once per consumer; skills read them from this file and the
environment. None hard-codes a board id, ticket prefix, or command.

| Placeholder             | Meaning                                                                  | Example                    |
| ----------------------- | ------------------------------------------------------------------------ | -------------------------- |
| `<TICKET_PREFIX>`       | Human-readable ticket prefix                                             | `AC`                       |
| `<TRACKER_DATA_SOURCE>` | Board or data-source identifier, preferably an environment variable name | `NOTION_TASKS_DATA_SOURCE` |
| `<BASE_BRANCH>`         | Branch every task branch is cut from                                     | `main`                     |
| `<WORKTREE_ROOT>`       | Parent directory for per-ticket worktrees; unset means one checkout      | `../repo-wt`               |
| `<STACKS>`              | Comma-separated stack keys, each with a gate rule under `.claude/rules/` | `ts, rust`                 |
| `<RUST_SKILL>`          | Rust conventions skill, when installed                                   | `rust`                     |

## Gates

Each stack's commands live in its gate file. `--with-docs` installs
`docs/agents/gates/<stack>.md` as `.claude/rules/<stack>.md`; Claude Code loads
it when a change touches a path in its `paths`, and a host without path-scoped
rules reads it for the touched stack. Run only that stack's gate.

A gate is the complete check set: narrow test, typecheck, lint, format,
non-mutating format check, and build. Zero errors and zero warnings. A warning
in any step — compiler, linter, or bundler, such as a chunk over
`chunkSizeWarningLimit` — is a failure to fix, never to silence by raising a
threshold or allowing the lint. `<RUST_SKILL>`, when set, loads before a Rust
gate.

## Read first

- **A handoff wins.** Read it first and treat it as the whole context for the
  turn. Then read only what the next command or next step names.
- Read `GLOSSARY.md` before exploring source, if it exists.
- Never read build output, dependency trees, coverage, or lockfiles.
- Search only when the glossary and the diff leave a real gap.

## Capability skills

A frontend workspace change loads `frontend-design`. A shadcn/ui project
(`components.json`) also loads `shadcn`; a project with `@ui-sdk/*` installed
also loads `ui-sdk`. The two are the UI layer choice: shadcn when the
components come from the registry with their styles, ui-sdk when `@ui-sdk/core`
supplies the behavior and the app supplies the styles; `docs/agents/ui.md`
compares them and says how a project declares its choice. Install the ones the
project uses with `--skill frontend-design,shadcn` or
`--skill frontend-design,ui-sdk`, or all of them with `--all`.

## Delegation

- **You own the checks.** No subagent, ever, for the diff review, for a gate,
  or for any CI/CD check. Run them in this session and read the result here.
- **Status is your own sentence.** A delegated job leaves the harness waiting,
  the user with no reply and no idea what to do. Never spawn one to "watch",
  "wait", or "check in the background": run the step, then say what it returned
  in the same turn.
- **Wait only on a command.** If something must be waited on, it is a foreground
  command with a timeout, or a command the user runs; never an agent holding the
  turn, never a poll loop.
- Delegate only read-only exploration whose output the next command consumes
  immediately, and never the stage you are in.

## Speed

The user delivers at the pace of your reply, so every turn is the shortest path
from evidence to a finished step.

- **One pass per change.** Batch every read, search, and edit before editing;
  run the gate once, after the last edit of the change.
- **No narration.** Never say what you are about to do, and never report a step
  before it ran. The next message is a result, a question, or a handoff.
- **Answer, don't ask.** A question the repo, the glossary, or the handoff can
  answer is answered; ask only for a decision only the user can make.
- **One form per round**, and the smallest one that settles the round.
- Stop at done: no extra verification, no re-read of a passing diff, no summary
  longer than the handoff needs.

## The 5-stage cycle

One request, five stages, in this order. Do not skip a stage; do not run two at
once.

**Todos are the shared cursor.** Initialize `Plan`, `Task`, `Build`, `Verify`,
`Reset`, with one todo per interview round plus "docs + ADR approved" inside
`Plan`. Print the list at session start and after every status change, active
stage first; keep a one-line marker (`Plan → Task → **Build** → Verify → Reset`)
in each reply. A phase starts only after the previous one is done.

### 1. Plan — `skill://grill-with-docs`

Run `skill://grill-with-docs`: one `ask` form per round, one field per question,
recommendation preselected, plus the optional **Ask me anything** field last.
Interview until the goal, non-goals, files, contracts, proof, and rollback are
unambiguous. No code before approval; if the request already names them, say so
and move on. Optional aids before it: `/skill:product-brainstorming` for an open
problem, `/skill:llm-wiki` for a persistent `docs/wiki/`; neither is a stage or
a replacement for the interview.

### 2. Task — one ticket, then a branch

No Build before the ticket; no branch before it. Search the board, ask
create-vs-reuse, create one ticket, set its planned state, write its body (see
**Tracker**), and cut `<type>/<TICKET_PREFIX>-<n>` from `origin/<BASE_BRANCH>`
on a clean tree — in its own worktree when `<WORKTREE_ROOT>` is set, leaving the
main checkout on `<BASE_BRANCH>` (see **Worktrees**). `docs/agents/tracker.md` is the interface; the adapter skill is
the only transport. If the adapter cannot run, stop — no `curl`, no fabricated
ticket, no branch — write the approved ADRs and glossary, and close with the
Build handoff. When the design is already settled, `skill://to-spec` writes the
same ticket body without a new interview; the approval gate, tracker record,
and branch still apply.

### 3. Build — `skill://tdd` (fresh context)

Failing test first, then the smallest change that passes; refactor green. Run
the touched stack's gate. Keep the ticket's seams, do not mock the unit under
test, and never broaden the ticket.

### 4. Verify — `skill://code-review-and-quality` (fresh context)

One `git diff` pass, read by you — never handed to a subagent — judged only
against the ticket's spec and the linked ADR ids:
correctness, readability, architecture, security, performance. Label findings
Required/Recommended/Optional; never rewrite silently. Keep findings in the
handoff while any is open. Once every finding is fixed and the checks are green,
update the pull request's status comment to **Approved** in place —
`gh pr comment <n> --edit-last`, never a second comment — then ask the user for
merge approval in one form (merge now, recommended when the gate holds, or
hold). The verdict is not merge authorization.

### 5. Reset — `skill://handoff` (fresh context)

Write the full handoff with the active todo, what shipped, what is open, and the
exact next command. Then stop.

## Maintenance lane

A mechanical, reversible change may land directly on `<BASE_BRANCH>` without a
ticket, branch, or pull request when it touches only documentation, checks, CI,
version pins, ignore rules, or release housekeeping; moves no shipped skill,
installer, lock format, adapter interface, stage, or gate; passes the full check
suite; and names its change and proof in the commit. It never weakens the merge
gate; `docs/agents/review.md` owns the details.

## Context and handoffs

Plan and Task share a session; Build, Verify, and Reset start fresh. The
handoff is the only link; `skill://handoff` owns the formats and start
procedure.

1. **Boundaries.** `[interview → approval → ticket/branch]` is one session. Every
   stage boundary writes the full 40-line handoff, even when the next phase
   continues here.
2. **File.** `$TMPDIR/<ticket>-handoff.md` once the branch names
   `<TICKET_PREFIX>-<n>`; before that `$TMPDIR/<repo>-handoff.md`. One per
   ticket; delete the repo file on the first ticket write; never commit it.
3. **Every turn.** Rewrite the compact handoff (at most 12 lines) when files,
   `HEAD`, the todo, next step, failing test, or a risk changed. Record only
   non-derivable state: phase and active todo, `HEAD`, what landed, next step
   and seam, one next command, failing test or repro, new risks, changed
   invariants. Derive ticket, files, and skills; never append a history.
4. **Start.** Read the branch and handoff first. Equal `HEAD` means run **Next
   command**; different means read `git diff --stat <handoff-head>..HEAD` and
   only the files that change the next command. Never replay the transcript or
   re-run checks.
5. **Subagents.** Never write the file; end with a compact `## Handoff` block;
   the parent folds it in. A delegated review, gate, or CI check is a review,
   gate, or CI check you did not do — see **Delegation**.
6. **Token discipline.** Read only what the next command names. Prefer
   `git diff --stat`, ranges, and one test file. Read failing lines, not logs;
   batch independent calls. Never re-read context or restate the plan, diff, or
   reply. Past roughly 200k input tokens, write the handoff and continue fresh.
7. **Same or fresh.** Every reply says the handoff is current at the ticket (or
   repo) path. At a user-waiting boundary, say the next phase starts fresh from
   it, or that the host cannot.

## Worktrees

Unset `<WORKTREE_ROOT>` means one checkout and one ticket at a time. Set, every
ticket gets its own worktree on its own branch, so Plan and Task stay in the
main checkout while Build and Verify run beside it on the shared `.git`:

`git worktree add -b <type>/<TICKET_PREFIX>-<n> "$WORKTREE_ROOT/<repo>-<TICKET_PREFIX>-<n>" origin/<BASE_BRANCH>`

- One ticket, one branch, one worktree; git refuses a second checkout of a
  branch, and two worktrees on one ticket would share
  `$TMPDIR/<ticket>-handoff.md`.
- Every Build, Verify, and Reset command runs there; the handoff's **Next
  command** starts with `cd`.
- Dependencies, generated files, env files, and the skills install are per
  checkout: install them before the first gate. Contract files are tracked, so
  `--with-docs` must not run again.
- Merge serially: after any merge, rebase the next branch on
  `origin/<BASE_BRANCH>` and re-run its gate.

`docs/agents/worktrees.md` owns the layout, cleanup, and failure modes; read it
before creating a worktree.

## Tracker

- The ticket is the whole record: plan, decisions, ADR links. Later skills
  append comments and move status — planned at creation, in-progress at Build,
  review while open, done at merge.
- **Body.** `Description`: one or two sentences, problem and fix. Body:
  `## Problem` (optional), `## Acceptance criteria` (one bullet per observable
  condition), `## Plan` (one checklist item per step, with artifact and proof),
  `## Verify` (exact command or click path), optional `## Decisions`, `## Close`
  at merge. Under ~20 blocks / 4 KB; never `Phase N —`, `Decision record —`,
  `Fix record`, `Execution log`, or `Planning log`. Titles are plain.
- **`done` gate.** Every plan step ticked and `## Close` naming the merged PR.
  Tick where the proof passes; an unchecked box on a done ticket is a defect.
- Commit `type(<TICKET_PREFIX>-<n>): description`; one ticket, one commit.
- Use the adapter skill for every tracker call — reads, creation, comments,
  status — never a hand-rolled API call. Interface `docs/agents/tracker.md`;
  worked adapter `adapters/notion/`.

## Pull requests

- Base `<BASE_BRANCH>`; title `type(<TICKET_PREFIX>-<n>): description`. The body
  carries `## Risk`, `## Standards`, and `## Spec`.
- **Create gate.** Never push or open a pull request on your own. Ask in one
  form — open it now or hold, recommendation open — plus the optional **Ask me
  anything** field; push and run `gh pr create` only after an explicit yes. One
  PR per ticket.
- **Merge gate.** Merge only when all three hold: the review returns **Approve**
  with no Required findings, every check is green, and the user explicitly
  approves the merge in this session. "Green", "LGTM", and plan approval are not
  merge approval; never self-merge. Never wait or poll CI on your own, and never
  spawn an agent to watch it: report the check status to the user, then stop.
  Wait only when the user explicitly asks, for example "merge when green", then
  wait for every check to pass and merge. When the gate holds, ask for merge
  approval in one form — merge now or hold, plus the optional **Ask me
  anything** field — and merge only on an explicit yes.
- When the gate holds, run `gh pr merge <n> --squash --delete-branch`. Never
  `--merge` or `--rebase` unless the consumer's overlay explicitly allows it.
- If the user holds or does not answer, leave the verdict and the exact merge
  command in the reply, then stop. The CI gate and human risk lane are in
  `docs/agents/review.md`.

## Commands

- **Isolate to the active workspace.** Run the package or workspace script, not
  a root-wide task, when one workspace is in scope.
- **Tests run single-run.** Never watch mode.
- **Narrowest check.** One test file, scoped lint and format, and the touched
  stack's `typecheck` or the workspace's `typecheck` script; report the exact
  commands. A root-wide check dumps context you pay for every turn.
- A dev server is the user's: hand off the command and click-path, never start
  it.
- Never declare a change verified from a build artifact or a cached result.
- A change touching only docs or config skips red/green: the touched stack's
  format check and scoped lint are its test.

## Conditional procedures

Read the linked file before acting when its condition holds:

- **A real browser session** — `docs/agents/browser-relay.md` before touching a
  relay form. Never press Submit, Send, Apply, Finish, or open a file-upload
  dialog; never touch legal-entity, equity, banking, or declaration controls;
  never assign `.value` or dispatch synthetic input.
- **A generated Drizzle migration** — `docs/agents/migrations.md` before
  committing.

## Decisions and ADRs

A decision becomes an ADR only when it is hard to reverse, surprising without
context, and the result of a real trade-off. Write `docs/adr/NNNN-kebab-title.md`
(next number, never reused) with `Status`, `Date`, `Context`, `Decision`,
`Alternatives`, `Consequences`, and add a row to `docs/adr/README.md`. Mark a
reversed decision `Superseded by NNNN`, never delete it. Everything else stays
in the plan and the ticket's `## Decisions`. `GLOSSARY.md` is vocabulary only;
product invariants belong in the consumer's overlay.
