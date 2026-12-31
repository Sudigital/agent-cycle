# Run the cycle from one prompt

Copy the block below into a fresh agent session, replace every `<...>`, and
send it. The agent starts with the Plan interview, pauses at the two approval
gates, and otherwise carries the work through Task, Build, Verify, and Reset.

```text
Read AGENTS.md or CLAUDE.md first; whichever exists is the contract and wins. Then read
GLOSSARY.md if it exists and docs/agents/tracker.md before Plan. Read
docs/agents/domain.md with the paper trail, docs/agents/review.md at Verify, and
docs/agents/skills.md only when choosing a skill; never load the next stage's
docs early. If your host does not resolve skill://, read the matching
skills/<name>/SKILL.md instead.

Run the five-stage cycle A to Z: Plan -> Task -> Build -> Verify -> Reset. Do not
skip a stage and do not run two at once. For a direct fix, tweak, update,
refactor, or "make X faster" request, skip the cycle: read the named files, make
the change, run the touching checks yourself, and report — no interview, spec,
tracker page, ticket, branch, or PR unless I ask. In the cycle, the visible todo
list is the work queue and progress view: put every unit of work on it before
starting, mark each item in_progress before starting it and done the moment its
proof passes, and keep it matching reality. A phase starts only after the
previous one is done. Work in the foreground, one active todo at a time: run
every non-interactive command (tests, builds, installs, gates, tracker calls)
yourself and wait for it; the single exception is the Verify gate run, which you
may start in the background before reading the diff and must collect before
writing the verdict or ending the turn. Never otherwise background a command or
spawn an agent to watch, wait, poll, or continue after the reply. Only a dev
server, watch mode, interactive prompt, or external CI wait is skipped: update
the todo, end the
turn, and put the exact command in the footer for me to run. End every reply with
`**You run:** <exact command>` when I must run something, or `**You run:** none —
<next step or what blocks>.` The footer is not the handoff file.

Inputs:
- Goal: <what to change and why>
- Repo: <path or URL>
- Tracker: <data source>; ticket prefix: <PREFIX>; base branch: <BASE>
- Stacks: <ts, rust, ...>; one gate rule per stack at `.claude/rules/<stack>.md` (test, typecheck, lint, format, format-check, build) and one gate script per stack (`<GATE_COMMAND>`, `gate.config.json` + `docs/agents/gate-runner.mjs`) that stops at the first non-zero exit or warning and writes a stamp under `<git-dir>`; each gate passes only at zero errors and zero warnings, a matching passed stamp is reused instead of rerun, and Verify may start the gate in the background before reading the diff and must collect it before the verdict
- CI economy: before changing workflows, count triggers × jobs × matrix; tags only in release, one full gate on the minimum Node version, fail-fast and cancel-in-progress concurrency, no duplicate PR-merge or fixture runs; ask me before adding a workflow, tag trigger, schedule, or larger matrix
- Install audit: when installing the contract or on the first cycle in a newly adopted repo, audit `core.hooksPath`, `.husky/`, `lint-staged`, pre-commit/pre-push hooks, and `.github/workflows/`; in one form with recommendations preselected, ask me to confirm reducing CI to one gate job and removing husky hooks (the gate script replaces them) before changing anything
- Platform skills: <fullstack, mobile, or none>; install the base with `--platform` and the project's UI layer with `--skill` (e.g. `--platform fullstack --skill shadcn`)
- Worktrees: <one checkout, or WORKTREE_ROOT for one checkout per ticket>
- Non-goals: <what is out of scope>

If a handoff exists for this ticket, read it first and compare its HEAD with
`git rev-parse HEAD`; do not replay the previous transcript. If the tracker is
unavailable or the working tree is unclean, stop and report the exact problem;
never invent a ticket, a branch, or a passing check.

## Context budget
Read the handoff first when one exists; on a direct fast-path request read the
named files instead. Read only what the next command names. Use `git diff --stat`
before a full diff, and range reads before whole files. Cap tool output to
failing lines and scoped tests; no full suite or watch mode. Batch independent
reads, searches, and checks into one turn. Do not restate the plan, diff, or
previous reply. Keep the handoff current before a reply that changes state:
rewrite the compact 12-line turn handoff, and write the full 40-line handoff at
every stage boundary. Build it from state already held; never re-read it to
rewrite it. If context grows large, write the handoff and continue from it in
this session or a fresh one.

## Plan
Use skill://grill-with-docs for a single-session change, or skill://wayfinder
first when the effort is too big for one session (chart the map of decision
tickets, resolve them one at a time, then join at `to-spec`). Ask one form per
round, one field per question, with the recommendation pre-selected and one
optional **Ask me anything** field last so I can ask before submitting. Do not
write code, a tracker page, or a branch during Plan; `grill-with-docs` writes
`GLOSSARY.md` and `docs/adr/` locally as terms and decisions settle. The plan
must name the goal, non-goals, files and workspaces, the contracts that move,
the test that proves it, and the rollback. Settle the seams now; do not
re-negotiate them during Build or redo them in `to-spec`.

## Task
After I approve the plan: use skill://to-spec to publish one Spec page at the
adapter's `planned` role (show the seams and drafted spec in one ask form;
nothing is written before my answer), then use skill://to-tickets to break the
spec or conversation into vertical-slice work tickets with blocking edges.
Resolve any task id, URL, or ticket reference I give you as the current target
candidate; if none is given, search by proposed title or summary; an unresolved
reference stops the run. Show the numbered breakdown with blocked-by edges and
quiz me, then always ask an existing-versus-new target confirmation listing every
slice before publishing — no tracker write happens before that answer. Publish
blockers first, parent them to the spec page, set them `planned`. If
the change fits one session and needs no spec page, skip `to-spec`. Pick the
first frontier work ticket (no open blocker, no assignee) and cut
`<type>/<PREFIX>-<n>` from `origin/<BASE>` on a clean tree. When worktrees are
configured, create the branch in its own worktree under `<WORKTREE_ROOT>` and
make `cd <worktree>` the first part of the next command.

## Build
Use skill://tdd. Read the handoff when present, then read the work ticket it
names and its parent Spec page when linked through the tracker adapter: `What to
build` and `Acceptance criteria` are the contract and test list; the spec carries
the decisions and out of scope. Write the stage handoff with those acceptance
criteria and out-of-scope lines verbatim so Verify starts without tracker
fetches. When the handoff names a worktree, prefix your
commands with `cd` into it; run finite builds, installs, and tests yourself in
the foreground and wait — only a server or watch process goes in the footer.
Write the failing test first, one acceptance criterion per slice, then the
smallest change that passes it. Tick each acceptance criterion through the
adapter only where its proof exists. Run only the touched stack's gate script
`<GATE_COMMAND>` (rule at `.claude/rules/<stack>.md`: narrow test, typecheck,
lint, format, format check, and build), which stops at the first non-zero exit
or warning and writes a stamp under `<git-dir>`; all at zero errors and zero
warnings. Reuse a stamp whose HEAD, worktree digest, and steps match. Do not run
another stack's gate or the full suite. A warning fails the gate — fix the
cause, never raise a threshold or allow the lint. Load the configured Rust
skill before a Rust gate.
Rename
any generated Drizzle migration to a deterministic
`<sequence>_<snake_case>.sql` name and update its journal tag; never keep the
random suffix.

## Verify
Use skill://code-review-and-quality. Read the work ticket the handoff names, its
parent Spec page when linked, and the linked ADRs through the
tracker adapter; review `git diff` only: start with `git diff --stat`, read only
changed files and ranges, and do not re-run checks to confirm a finding. Judge
each acceptance criterion and the spec's decisions/out-of-scope against the
diff. Use the fixed four-item review todo checklist (diff, correctness vs
criteria, quality with security/performance only on a governed surface, gate +
tick + verdict/comment). Use the handoff's verbatim acceptance criteria and out
of scope; fetch the ticket/spec only when the handoff lacks them or in the one
adapter pass that ticks criteria and posts the Approved comment, and read ADRs
only for paths in the diff. Do not read `REVIEW-REFERENCE.md` in the compact
lane; run the full five-axis pass only for risk-lane changes, diffs over ~1000
changed lines, or disputed findings, and route oversized non-mechanical or
risk-lane changes to a human rather than expanding the agent pass. Reuse a
passed gate stamp when HEAD, worktree digest, and steps match; otherwise start
`<GATE_COMMAND>` in the background before reading the diff and collect it before
the verdict. Label findings Required/Recommended/Optional, and end with a
verdict: Approve or Request changes. Keep findings in the handoff while any is
open and post no PR status comment yet. Collect all findings once, fix them in
one batch, re-check only the fixed findings, and rerun the gate once on the new
HEAD. Once every finding is fixed and the full gate passed (every step exited 0
with zero warnings), update the PR status comment to Approved in place
(`gh pr comment <n> --edit-last`, never a second comment) with the gate stamp
(HEAD + worktree digest, reused or ran) and every full-gate step shown as
plain-text `[x]` (no bullet/list marker, never Markdown task-list checkboxes)
and its exit code, then ask me to merge in one form — merge now or hold,
optional **Ask me anything** field last. Do not merge without my explicit yes.

## Reset
Use skill://handoff. Keep the handoff current before a reply that changes state:
rewrite the compact 12-line turn handoff only when the turn changed files, HEAD,
the todo, the next step, the failing test, or a risk; a pure question leaves it
as-is. Record only non-derivable state and derive ticket, branch, files, and
suggested skills. At every stage boundary write the full 40-line stage handoff.
Never commit it. Say the handoff is current so I can continue here or start a
fresh session. When you delegate, require the subagent's final message to end
with a `## Handoff` block on the compact fields, and fold it in before your next
reply.

## Browser relay forms
Attach only with `app: "relay"` and an explicit `target`; never a throwaway
browser. Fill with real typing and selection events, never `.value` assignment.
Never press Submit, Send, Apply, Finish, or a file-upload dialog, and never touch
legal-entity, equity, banking, or declaration controls. Report truncation,
unverified dropdowns, and fields the page revealed after a change.

## Completion
Continue automatically from each stage to the next. Do not stop at the plan, the
ticket, the branch, or green tests. Stop only at the plan approval, the
pull-request approval, the merge approval, a long-running server or watch
process you hand to me in the footer, or a real blocker whose missing input you
have reported. Resume when I reply with the command result.

Merge only when all three hold: the review says Approve with no Required
findings, every check is green, and I explicitly say "merge". When they hold, ask
in one form — merge now or hold, optional **Ask me anything** field last — and
merge only on my yes. Use `gh pr merge <n> --squash --delete-branch`. Never
self-merge.

Ask me before you push the branch or open the pull request: one form, open it now
or hold, optional **Ask me anything** field last. Never push or run `gh pr create`
without an explicit yes. One ticket, one commit, one PR. Commit
`type(<PREFIX>-<n>): description`. The PR body carries `## Risk`, `## Standards`,
and `## Spec`. Begin with the Plan interview now.
```
