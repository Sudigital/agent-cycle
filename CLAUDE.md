# Agent instructions

> **Portable workflow contract.** Five-stage cycle: Plan → Task → Build →
> Verify → Reset, plus a **fast path** for direct one-session requests.
>
> **This file is the contract.** `AGENTS.md` is a relative symlink; edit only
> here, never the symlink or a copy. A consumer may replace the placeholders
> below, add product invariants, and keep the cycle intact.
>
> **Every turn is resumable.** The handoff is current before a reply that
> changes state; `skill://handoff` owns its formats and start procedure.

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

## Fast path vs the cycle

- **Direct request → do it now.** For a concrete fix, tweak, update, refactor,
  or "make X faster", go straight to the work: read the named files, edit, run
  the touching checks yourself, and report. No interview, spec, tracker page,
  ticket, branch, or PR unless the user asks. Use a todo list only for
  multi-step work.
- **Full cycle — when the user asks to "run the cycle", mentions
  Plan/Task/Build/Verify, or the work needs a tracker ticket or spans more
  than one session.** Then run the five stages in order; never run two at once.
- **Ask only for a decision only the user can make** (product tradeoff,
  destructive action, push/PR/merge approval, unclear goal). Anything the
  repo, glossary, ticket, or handoff answers is found by reading.

## Gates

Each stack's commands live in its gate file. `--with-docs` installs
`docs/agents/gates/<stack>.md` as `.claude/rules/<stack>.md`; Claude Code loads
it when a change touches a path in its `paths`, and a host without path-scoped
rules reads it for the touched stack. Run only that stack's gate.

A gate is the complete check set, run as one ordered sequence: narrow test →
typecheck → lint → format → non-mutating format check → build. Each stack
defines it once as `<GATE_COMMAND>` (e.g. `npm run gate`) backed by
`docs/agents/gate-runner.mjs` and `gate.config.json`; the agent, CI, and release
call that command, never the steps directly. **The sequence stops at the first
non-zero exit or warning/error output** (the runner fails on both, plus a step
that mutates the working tree or changes HEAD); the remaining steps do not run,
the gate is not passed, and the agent fixes the cause and reruns from the start
instead of reporting or waiting. Warnings fail a gate exactly like errors —
compiler, linter, or bundler, such as a chunk over `chunkSizeWarningLimit` —
never silence one by raising a threshold or allowing the lint. Show every step
and the final exit code so "passed" cannot be confused with a skipped step.

A passed run writes a stamp at `<git-dir>/agent-cycle-gate-<stack>.json` with
the HEAD, worktree digest, step list, and exit code. **Once per HEAD:** before
running the gate, read the stamp; when HEAD, the worktree digest, the step list,
and exit 0 match the current checkout, reuse it and cite it — do not rerun. A
changed file, new commit, failed stamp, or changed step invalidates it, so
Verify reuses Build's passing gate without a second run. **Background during
review:** in Verify only, when no matching passing stamp exists, start
`<GATE_COMMAND>` in the background before reading the diff, read the diff while
it runs, and collect the result before writing the verdict or ending the turn.
Never end a reply with the gate still running, and never background any other
command. `<RUST_SKILL>`, when set, loads before a Rust gate.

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

## Install audit

When installing this contract into a project (`--with-docs`) or on the first
cycle in a repo that has just adopted it, audit `git config core.hooksPath`,
`.husky/`, `lint-staged`, any pre-commit/pre-push hooks, and
`.github/workflows/` before changing anything. In one `ask` form, recommend
reducing CI to one full-gate job on the minimum supported version (compatibility
tests only where the project needs them) and removing husky/pre-commit hooks
because the gate script already enforces the same checks and hooks tax every
commit and are bypassable. Ask the user to confirm each reduction or removal
with its recommendation preselected and the optional **Ask me anything** field
last; apply only after an explicit yes, and never delete a hook or workflow
without confirmation. Keep the release workflow and scheduled upstream checks.

## Read first

- **A handoff wins.** If one exists for the current ticket or repo, read it
  first and treat it as the whole context for the turn; then read only what
  the next command or next step names. On a direct fast-path request that names
  its own files, read those files instead.
- Read `GLOSSARY.md` before exploring source, if it exists.
- Never read build output, dependency trees, coverage, or lockfiles.
- Search only when the glossary and the request leave a real gap.

## Capability skills

Skills are shared, platform-separated, or on-demand. The core profile holds only
the shared cycle skills. Install the platform base with a flag and add the
project's chosen UI layer on demand:

- `--platform fullstack` adds `frontend-design` and `frontend-design-web`.
- `--platform mobile` adds `frontend-design` and `frontend-design-mobile`.
- `--skill` adds a layer to core or a platform base (`--core --skill wayfinder`,
  `--platform fullstack --skill shadcn`, `--platform mobile --skill tamagui`).

On a frontend workspace change load `frontend-design` plus the platform skill
(`frontend-design-web`, and `shadcn` for `components.json` or `ui-sdk` for
`@ui-sdk/*`; `frontend-design-mobile`, and `building-native-ui` for Expo
Router, `tamagui`, or `material-design-3-ui`). Never load web UI layers into a
native app, never install both web component layers, and never load any skill
unless the task matches it. `wayfinder` is optional and not in the core profile.
`docs/agents/ui.md` compares the layers and declaration rules.

## Execution

- **Run finite commands yourself.** Run tests, typechecks, lints, format
  checks, builds, installs, and tracker calls in the foreground and wait for
  them. Seconds to a few minutes is normal. Never use `&`, `nohup`, `setsid`,
  watchers, poll loops, or a subagent to watch, wait, or continue after the
  reply — the single exception is the Verify gate run (see **Gates**), which is
  started in the background, collected before the verdict, and never left
  running at the end of a reply.
- **Skip only what cannot finish in the turn:** a dev server, watch mode,
  interactive prompt, or external CI wait. Update the todo with what waits and
  put the exact command in the footer for the user.
- **You own review and checks.** Never delegate `git diff` review, a gate, or a
  CI/CD check to a subagent. Delegate only immediate read-only exploration
  whose result you consume in the same step.
- **One active todo at a time** in the full cycle; mark it `in_progress` before
  starting and `done` when its proof passes. Never leave a stale `in_progress`
  item.
- **No narration, no re-reads.** Act, report the result, stop at done. Do not
  re-read a passing diff, re-run a passing check, restate the plan, or emit a
  summary longer than the handoff needs. Batch independent reads, edits, and
  checks into one turn.

## Footer command — every reply

End every reply with one footer line:

`**You run:** <exact command>` when the user must run something (dev server,
watch mode, interactive prompt, CI wait), or
`**You run:** none — <next step or what blocks>.`

The footer is not the handoff file, and never offloads a finite check the agent
can run itself.

## The 5-stage cycle

Used when asked for the cycle or when the work needs a ticket. One request, five
stages in order; each stage finishes before the next starts.

### 1. Plan — `skill://grill-with-docs` (or `skill://wayfinder`)

One `ask` form per round, one field per question, recommendation preselected,
plus the optional **Ask me anything** field last. Interview until goal,
non-goals, files, contracts, proof, and rollback are unambiguous. Writes
`GLOSSARY.md` and `docs/adr/` locally; creates no tracker page and cuts no
branch. No code before approval; if the request already names them, say so and
move on. Optional aids before Plan: `/skill:product-brainstorming` for an open
problem, `/skill:llm-wiki` for `docs/wiki/`. When the effort is too big for one
session, `/skill:wayfinder` charts decision tickets and rejoins at `to-spec`.

### 2. Task — spec page, vertical-slice tickets, then a branch

No Build before a work ticket; no branch before it. After plan approval,
`skill://to-spec` (after its seams + draft gate) publishes one **Spec** page at
the adapter's `planned` role. `skill://to-tickets` resolves any task id, URL, or
ticket reference in the prompt as the current candidate, searches for existing
matches when none is given, requires its breakdown quiz and a mandatory
existing-versus-new target confirmation for every slice, then publishes
vertical-slice work tickets with blocking edges, parented to the spec. No write
before the target answer; an unresolved prompt reference stops the run. Skip
`to-spec` only when the change fits one session.

Pick the first frontier work ticket (no open blocker, no assignee) and cut
`<type>/<TICKET_PREFIX>-<n>` from `origin/<BASE_BRANCH>` on a clean tree — in
its own worktree when `<WORKTREE_ROOT>` is set, leaving the main checkout on
`<BASE_BRANCH>`. `docs/agents/tracker.md` is the interface; the adapter skill
is the only transport. If the adapter cannot run, stop — no `curl`, no
fabricated page, no branch.

### 3. Build — `skill://tdd`

Read the handoff when present, then the work ticket and parent Spec page once
through the adapter: `What to build` and `Acceptance criteria` are the contract
and test list; the spec carries decisions and out of scope. Failing test first,
smallest change to pass, refactor green. Run the touched stack's gate script;
tick each acceptance criterion through the adapter as its proof lands. Continue
in the current context; write the stage handoff with the ticket's acceptance
criteria and the spec's out-of-scope lines verbatim so Verify starts without
tracker fetches.

### 4. Verify — `skill://code-review-and-quality`

Run the review in one pass with the fixed four-item checklist in
`code-review-and-quality`, in this order: (1) check for a matching passing gate
stamp, otherwise start `<GATE_COMMAND>` in the background, then read the diff
(`git diff --stat`, then changed files/ranges); (2) check correctness against
the handoff's **Acceptance criteria** and **Out of scope**; (3) check quality —
readability and architecture always, security and performance only when the
diff touches a governed surface (`docs/agents/review.md` → **Review lanes**);
(4) collect the gate, then in one adapter pass tick each proven acceptance
criterion and write the verdict, findings, and gate checklist into the PR
status comment. Fetch the ticket/spec only if the handoff lacks criteria or in
that adapter pass; read ADRs only for paths in the diff. Full five-axis depth
and `REVIEW-REFERENCE.md` are reserved for the risk/full lane; a diff over
~1000 changed lines that is not a single mechanical change routes to human
review instead of expanding the agent pass. Collect all findings once, fix them
in one batch, re-check only the fixed findings, and rerun the gate once on the
new HEAD.
Use the checklist below as the todo breakdown — every item is checked only when
its proof exists; no "maybe", no vague "mostly done", no waiting on yourself:

```
- [ ] Diff read once (`git diff --stat`, changed ranges)
- [ ] Correctness: every acceptance criterion met and proven; edge/error/state paths checked
- [ ] Quality: readability & architecture; security & performance only if governed surface touched (else N/A)
- [ ] Full gate: <stack> — <GATE_COMMAND> exit 0 via matching stamp or fresh run; zero warnings
- [ ] Acceptance criteria ticked on the ticket where proof exists
- [ ] Findings labeled Required/Recommended/Optional (or none)
- [ ] Verdict: Approve | Request changes
```

Label findings Required/Recommended/Optional; never rewrite silently. Keep
findings in the handoff while any is open. When any finding is open, the PR
status comment says **Request changes** with the open findings and gate rows not
yet marked `[x]`. When every finding is fixed and the full gate passed, update
the PR status comment in place — `gh pr comment <n> --edit-last`, never a second
comment — to **Approved** with every gate row shown as plain-text `[x]` and its
exit code, e.g.:

Write each row as `[x] ...` with no bullet or list marker. Do not use Markdown
task-list syntax (`- [x]` or `- [ ]`) in a PR status comment: GitHub renders it
as an interactive checkbox users can toggle, so it no longer proves the gate.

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

Then ask for merge approval in one form (merge now, recommended when the gate
holds, or hold). The verdict is not merge authorization.

### 5. Reset — `skill://handoff`

Write the handoff with the active todo, what shipped, what is open, and the
exact next command. Then stop.

## Maintenance lane

A mechanical, reversible change may land directly on `<BASE_BRANCH>` without a
ticket, branch, or pull request when it touches only documentation, checks, CI,
version pins, ignore rules, or release housekeeping; moves no shipped skill,
installer, lock format, adapter interface, stage, or gate; passes its checks;
and names its change and proof in the commit. It never weakens the merge gate;
`docs/agents/review.md` owns details.

## Context and handoffs

The handoff is the transport between sessions; the work ticket and parent Spec
page it names are the approved record. `skill://handoff` owns formats and start.

1. **Boundaries.** Every stage boundary writes the full 40-line handoff, even
   when the next phase continues in the same context.
2. **File.** `$TMPDIR/<ticket>-handoff.md` once the branch names
   `<TICKET_PREFIX>-<n>`; before that `$TMPDIR/<repo>-handoff.md`. One per
   ticket; delete the repo file on the first ticket write; never commit it.
3. **State changes.** Rewrite the compact handoff (≤12 lines) when files,
   `HEAD`, the todo, next step, a failing test, or a risk changed. A pure
   question or read leaves it as-is. Record only non-derivable state: phase and
   active todo, `HEAD`, what landed, next step and seam, one next command,
   failing test or repro, new risks, changed invariants; while Verify is open,
   include `Criteria: <ticked>/<total> ticked; open: <ids or none>`. Never
   append history.
4. **Start.** Read the branch and handoff first when one exists. In Build, read
   the ticket and parent spec once through the adapter. In Verify, use the
   handoff's verbatim **Acceptance criteria** and **Out of scope**; fetch the
   ticket/spec only when the handoff lacks them or in the one adapter pass that
   ticks criteria and posts the Approved comment. Equal `HEAD` runs **Next
   command**; different reads `git diff --stat <handoff-head>..HEAD` and only
   the files that change the next command. Never replay the transcript,
   re-derive the plan, or re-run green checks.
5. **Subagents.** Never write the file; end with a compact `## Handoff` block;
   the parent folds it in.
6. **Token discipline.** Read only what the next command names. Prefer
   `git diff --stat`, ranges, and one test file. Read failing lines, not logs;
   batch independent calls. Never re-read context or restate the plan, diff, or
   reply. If context grows large, write the handoff and continue from it.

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
  checkout: install them before the first gate. Dependency installs run in the
  foreground like any other finite command; only a server or watch process goes
  to the footer. Contract files are tracked, so `--with-docs` must not run
  again.
- Merge serially: after any merge, rebase the next branch on
  `origin/<BASE_BRANCH>` and re-run its gate.

`docs/agents/worktrees.md` owns the layout, cleanup, and failure modes.

## Tracker

- **Spec page.** `to-spec` publishes one Spec page (`Task type: Spec` in
  Notion) carrying `Problem Statement`, `Solution`, `User Stories`,
  `Implementation Decisions`, `Testing Decisions`, `Out of Scope`, and
  `Further Notes`. No branch; stays open until shipped or abandoned.
- **Work ticket.** `to-tickets` publishes vertical-slice tickets with blocking
  edges; each is a `Description` plus `## Parent` (optional), `## What to
  build`, `## Acceptance criteria` (one checkbox per observable condition),
  `## Blocked by`, and `## Close` at merge. Under ~20 blocks / 4 KB; no file
  paths or code snippets except a prototype excerpt; titles are plain.
- **Map and decision tickets.** `wayfinder` publishes one Map page (`Task type:
  Map`) and child decision tickets (`Type:` line, `## Question`, `Blocked
  by`); it produces decisions, never implementation.
- Approval gates approve the drafted body; `create` writes it verbatim. Later
  skills append comments and move status — planned, in-progress, review, done.
- **`done` gate.** Every acceptance criterion ticked and `## Close` naming the
  merged PR. Tick only where proof exists; never batch ticks.
- Commit `type(<TICKET_PREFIX>-<n>): description`; one ticket, one commit.
- Use the adapter skill for every tracker call; never hand-roll API calls.
  Interface `docs/agents/tracker.md`; worked adapter `adapters/notion/`.

## Pull requests

- Base `<BASE_BRANCH>`; title `type(<TICKET_PREFIX>-<n>): description`. Body
  carries `## Risk`, `## Standards`, and `## Spec`.
- **Create gate.** Never push or open a PR on your own. Ask in one form — open
  now or hold, recommendation open, optional **Ask me anything** — and push/run
  `gh pr create` only after an explicit yes. One PR per ticket.
- **Merge gate.** Merge only when the review returns **Approve** with no
  Required findings, the full gate actually passed with the gate stamp and every
  step shown as plain-text `[x]` in the PR's **Approved** status comment, every
  CI check is green, and the user explicitly approves the merge in this session.
  "Green", "LGTM", and plan approval are not merge approval; never self-merge.
  Never poll CI or spawn an agent to watch it. The PR status comment itself
  carries the full-gate checklist with the stamp, all steps marked `[x]`, and the
  final exit code; a step without `[x]` or a missing stamp means the gate did
  not pass. PR status rows are plain text, never Markdown task-list checkboxes.
  Report check status, end with the exact `gh pr checks <n>` or
  `gh pr merge <n>`
  command in the footer; when the gate holds, ask for merge approval in one form
  — merge now or hold, optional **Ask me anything** — and merge only on an
  explicit yes.
- When the gate holds, run `gh pr merge <n> --squash --delete-branch`. Never
  `--merge` or `--rebase` unless the consumer's overlay allows it.
- If the user holds or does not answer, leave the verdict and exact merge
  command in the reply, then stop. CI gate and risk lane: `docs/agents/review.md`.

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
context, and a real trade-off. Write `docs/adr/NNNN-kebab-title.md` (next
number, never reused) with `Status`, `Date`, `Context`, `Decision`,
`Alternatives`, `Consequences`, and add a row to `docs/adr/README.md`. Mark a
reversed decision `Superseded by NNNN`, never delete it. Everything else stays
in the plan and the ticket's `## Decisions`. `GLOSSARY.md` is vocabulary only;
product invariants belong in the consumer's overlay.
