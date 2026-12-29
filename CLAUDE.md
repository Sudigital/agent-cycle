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
gate. The agent runs a gate command itself only when it is short and finite;
longer commands follow **Footer command — every reply** and are run by the user.

## CI economy

Before adding or changing a CI workflow, audit its cost: count triggers × jobs ×
matrix entries. Prefer one workflow per event — tags only in the release
workflow, never also in CI; one full-gate job on the minimum supported Node
version with compatibility tests run without reinstalling dependencies;
`fail-fast: true` and concurrency with `cancel-in-progress: true` for PR and
branch runs, never for releases; skip duplicate CI for PR merge commits on the
base branch while direct pushes still run; run expensive fixture/tarball checks
once, not per matrix entry. Ask the user before adding a workflow, tag trigger,
schedule, or larger matrix when Actions quota matters, and report the expected
job count and minutes.

## Read first

- **A handoff wins.** Read it first and treat it as the whole context for the
  turn. Then read only what the next command or next step names; in Build and
  Verify, the work ticket and its parent Spec page that the handoff names are
  the approved spec, read once through the adapter.
- Read `GLOSSARY.md` before exploring source, if it exists.
- Never read build output, dependency trees, coverage, or lockfiles.
- Search only when the glossary and the diff leave a real gap.

## Capability skills

Skills are shared, platform-separated, or on-demand. The core profile holds only
the shared cycle skills. Install the platform base with a flag and add the
project's chosen UI layer on demand:

- `--platform fullstack` adds `frontend-design` and `frontend-design-web`.
- `--platform mobile` adds `frontend-design` and `frontend-design-mobile`.
- `--skill` adds a layer to core or a platform base (`--core --skill wayfinder`,
  `--platform fullstack --skill shadcn`, `--platform mobile --skill tamagui`).

A frontend workspace change loads `frontend-design` plus its platform skill: on
a web/fullstack workspace `frontend-design-web` and the declared UI layer
(`shadcn` for `components.json`, `ui-sdk` for `@ui-sdk/*`); on a native mobile
app `frontend-design-mobile` and the project's mobile skills
(`building-native-ui` for Expo Router, `tamagui`, `material-design-3-ui` for
Material 3). Never load web UI layers into a native app, and never install both
web component layers. `wayfinder` is an optional on-demand multi-session Plan
on-ramp; it is not in the core profile. `docs/agents/ui.md` compares the layers,
the platform bases, and the declaration rules.

## Delegation and foreground work

- **You own the checks.** No subagent, ever, for the diff review, for a gate,
  or for any CI/CD check. Run them in this session and read the result here.
- **No background work.** Never spawn a subagent or shell job to watch, wait,
  poll, or continue after the reply. Never background a command (`&`, `nohup`,
  `setsid`), attach a supervised daemon, or run a poll loop. Run every short
  finite step in the foreground in this session and state what returned in the
  same reply.
  A dev server is the user's: hand over the command and click path, never start
  it. Anything that must be waited on goes to the footer for the user to run;
  never wait or poll on it yourself.
- **One active todo at a time.** Work only the todo item marked `in_progress`;
  finish it or update it with the blocker before starting another. Never fan out
  parallel work outside the todo list.
- **Only immediate read-only delegation.** Delegate only read-only exploration
  whose result the active todo consumes immediately; wait for it in the same
  step and fold it in before marking the todo done. Never delegate the stage you
  are in.

## Footer command — every reply

“Hand off to the user” in this contract means this **footer**, not the
`skill://handoff` state file.

- End every reply with a footer whose last line is
  `**You run:** <exact command>` when the user must run something, or
  `**You run:** none — <next step or what blocks>.` The footer is the only
  place the user-facing next command lives; never bury it in prose or end a
  turn without one. The handoff file records session state; the footer hands
  the next command to the user.
- **Agent-run commands are short and finite only.** The agent may run a command
  itself only when it is non-interactive and expected to finish in a few
  seconds (use a short timeout, at most 10 s). Anything longer — build, full
  suite, install, watch, server, CI/external wait, interactive prompt, or any
  command that does not return within the timeout — is never run by the agent,
  foreground or background: cancel it, update the todo with what waits, end the
  turn, and put the exact command in the footer for the user to run. Never leave
  the user waiting on a silent command.

## Speed

The user delivers at the pace of your reply, so every turn is the shortest path
from evidence to a finished step.

- **One pass per change.** Batch every read, search, and edit before editing;
  run the gate's short finite commands once, after the last edit of the change.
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

**Todos are the shared cursor — update them as you work.** Initialize `Plan`,
`Task`, `Build`, `Verify`, `Reset`, with one todo per interview round plus
"docs + ADR approved" inside `Plan`. The todo list is the only work queue: every
unit of work is an item before it starts, and no work happens outside it. Mark
the item `in_progress` before starting it and `done` the moment its proof
passes — never in a batch at the end, never after a later step. Print the list
at session start and after every status change, active stage first; keep a
one-line marker (`Plan → Task → **Build** → Verify → Reset`) in each reply. A
phase starts only after the previous one is done. Before every reply the list
must match reality: no stale `in_progress` item left behind while a command,
subagent, or background task still runs; if you are blocked or waiting on the
user, name the active item and the blocker. A user must be able to read the list
alone and know what is done and what is running now.

### 1. Plan — `skill://grill-with-docs` (or `skill://wayfinder`)

Run `skill://grill-with-docs`: one `ask` form per round, one field per question,
recommendation preselected, plus the optional **Ask me anything** field last.
Interview until the goal, non-goals, files, contracts, proof, and rollback are
unambiguous. It writes `GLOSSARY.md` and `docs/adr/` locally in the repo; it
creates no tracker page and cuts no branch. No code before approval; if the
request already names them, say so and move on. Optional aids before it:
`/skill:product-brainstorming` for an open problem, `/skill:llm-wiki` for a
persistent `docs/wiki/`; neither is a stage or a replacement for the interview.

When the effort is too big for one agent session, start with
`/skill:wayfinder` instead: it charts a shared map of decision tickets on the
tracker, resolves them one at a time until the way to the destination is clear,
then joins this chain at `skill://to-spec`.

### 2. Task — spec page, vertical-slice tickets, then a branch

No Build before a work ticket; no branch before it. After the plan approval,
`skill://to-spec` (after its seams + draft gate) publishes one **Spec** page at
the adapter's `planned` role; `skill://to-tickets` resolves any task id, URL, or
ticket reference in the prompt as the current candidate, searches the tracker
for existing matches when none is given, and then requires both its breakdown
quiz and a mandatory existing-versus-new target confirmation for every slice
before it publishes the **vertical-slice work tickets** with their blocking
edges, parented to the spec when there is one. Nothing is written before that
target answer; an unresolved prompt reference stops the run instead of creating
a replacement page. Skip `to-spec` only when the change fits one session and
needs no spec page; `to-tickets` can slice the conversation directly.

Pick the first frontier work ticket (no open blocker, no assignee) and cut
`<type>/<TICKET_PREFIX>-<n>` from `origin/<BASE_BRANCH>` on a clean tree — in
its own worktree when `<WORKTREE_ROOT>` is set, leaving the main checkout on
`<BASE_BRANCH>` (see **Worktrees**). `docs/agents/tracker.md` is the interface;
the adapter skill is the only transport. If the adapter cannot run, stop — no
`curl`, no fabricated page, no branch — write the approved local docs and close
with the handoff.

### 3. Build — `skill://tdd` (fresh context)

Read the work ticket the handoff names through the tracker adapter, and its
parent Spec page when linked, before the first test: `What to build` and
`Acceptance criteria` are the contract and test list; the spec carries the
decisions and out of scope. Failing test first, then the smallest change that
passes; refactor green. Run the touched stack's gate using only short finite
commands; any longer command goes to the footer for the user. Tick each
acceptance criterion through the adapter as its proof lands, do not mock the
unit under test, and never broaden the ticket.

### 4. Verify — `skill://code-review-and-quality` (fresh context)

Read the work ticket, its parent Spec page when linked, and the linked ADR ids.
One `git diff` pass, read by you — never handed to a subagent — judged only
against that spec: correctness, readability, architecture, security,
performance; each acceptance criterion must be met and ticked where its proof
exists. Label findings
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
installer, lock format, adapter interface, stage, or gate; passes its short
finite checks (long check commands are run by the user via the footer); and
names its change and proof in the commit. It never weakens the merge
gate; `docs/agents/review.md` owns the details.

## Context and handoffs

Plan and Task share a session; Build, Verify, and Reset start fresh. The
handoff is the transport; the work ticket and parent Spec page it names are the
approved record, and Build and Verify read them through the adapter.
`skill://handoff` owns the formats and start procedure.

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
4. **Start.** Read the branch and handoff first; in Build and Verify, read the
   work ticket and its parent Spec page (when linked) once through the tracker
   adapter — they are the approved spec, not a second summary. Equal `HEAD`
   means run **Next command** only if it is short and finite; different means
   read `git diff --stat <handoff-head>..HEAD` and only the files that change
   the next command. A long, interactive, or waiting **Next command** follows
   **Footer command — every reply** for the user. Never replay the transcript,
   re-derive the plan, or re-run checks; re-read only the acceptance criterion
   that is due.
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
  command** starts with `cd` (and is a short finite command, or a footer handoff
  to the user).
- Dependencies, generated files, env files, and the skills install are per
  checkout: install them before the first gate. Dependency installs and
  submodule setup are usually long — hand them to the user via the footer, never
  run them yourself. Contract files are tracked, so `--with-docs` must not run
  again.
- Merge serially: after any merge, rebase the next branch on
  `origin/<BASE_BRANCH>` and re-run its gate.

`docs/agents/worktrees.md` owns the layout, cleanup, and failure modes; read it
before creating a worktree.

## Tracker

- **Spec page.** `to-spec` publishes one Spec page (`Task type: Spec` in
  Notion) carrying `Problem Statement`, `Solution`, `User Stories`,
  `Implementation Decisions`, `Testing Decisions`, `Out of Scope`, and
  `Further Notes`. It records decisions already made; it has no branch and stays
  open until the work ships or is abandoned.
- **Work ticket.** `to-tickets` publishes vertical-slice tickets with blocking
  edges; each is a `Description` (one or two sentences: what it delivers) plus
  `## Parent` (optional spec page), `## What to build`, `## Acceptance criteria`
  (one checkbox per observable condition), `## Blocked by`, and `## Close` at
  merge. No file paths or code snippets except a prototype excerpt. Under ~20
  blocks / 4 KB; never `Phase N —`, `Decision record —`, `Fix record`,
  `Execution log`, or `Planning log`. Titles are plain.
- **Map and decision tickets.** `wayfinder` publishes one Map page
  (`Task type: Map`) and its child decision tickets (`Type:` line, `## Question`,
  `Blocked by`); it produces decisions, never implementation.
- The skill's approval gate approves the drafted artifact body; `create` writes
  it verbatim, and Build and Verify read the work ticket and parent Spec page
  through the adapter. Later skills append comments and move status — planned at
  creation, in-progress at Build, review while open, done at merge or
  resolution.
- **`done` gate.** Every acceptance criterion ticked and `## Close` naming the
  merged PR. Tick through the adapter where the proof passes; an unchecked box
  on a done ticket is a defect.
- Commit `type(<TICKET_PREFIX>-<n>): description`; one ticket, one commit.
- Use the adapter skill for every tracker call — reads, creation, body writes,
  ticks, comments, status — never a hand-rolled API call. Interface
  `docs/agents/tracker.md`; worked adapter `adapters/notion/`.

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
  spawn an agent to watch it — not even when the user says "merge when green".
  Report the check status, update the todo, and end with the exact `gh pr checks`
  or `gh pr merge` command in the footer for the user to run; when the gate holds,
  ask for merge approval in one form — merge now or hold, plus the optional
  **Ask me anything** field — and merge only on an explicit yes.
- When the gate holds, run `gh pr merge <n> --squash --delete-branch`. Never
  `--merge` or `--rebase` unless the consumer's overlay explicitly allows it.
- If the user holds or does not answer, leave the verdict and the exact merge
  command in the reply, then stop. The CI gate and human risk lane are in
  `docs/agents/review.md`.

## Commands

- **Short finite commands only.** The agent may run a command itself only when
  it is non-interactive and expected to finish in a few seconds (short timeout,
  at most 10 s). Long builds, installs, full suites, watch modes, servers, CI
  waits, and interactive commands are never started; hand the exact command to
  the user in the footer.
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
