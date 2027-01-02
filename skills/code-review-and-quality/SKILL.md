---
name: code-review-and-quality
description: Conducts multi-axis code review. Use before merging any change. Use when reviewing code written by yourself, another agent, or a human. Use when you need to assess code quality across multiple dimensions before it enters the main branch. Use when asked to review a diff or a pull request, even when the diff is pasted inline.
---

# Code Review and Quality

## Start and finish

Start: read the handoff if the session has one. Use its **Acceptance criteria**
and **Out of scope** as the review contract; fetch the work ticket through the
tracker adapter and read the local spec file its `## Parent` names under
`docs/planning/<effort-slug>/spec.md` only when the handoff lacks them or when
ticking/commenting. Read linked ADRs only for paths in the diff. Review only
`git diff`: start with `git diff --stat`, read changed files and the ranges they
need. Do not read the previous transcript, the whole repository, or the
ticket's older history. Finish: overwrite the handoff with findings by severity,
open risks, the verdict (**Approve** or **Request changes**), the full-gate
checklist (gate command, stamp HEAD + worktree digest, reused or run), and the
`gh pr checks` command. When every finding is fixed and the gate passed, update
the PR status comment to **Approved** in place (`gh pr comment <n> --edit-last`)
with the gate stamp and every full-gate step shown as plain-text `[x]`, then ask
for merge approval.

## Review todo breakdown

Create these four todos in order before reading the diff; mark each `done` only
when its concrete output exists. It is a fixed checklist, not an open-ended
study:

1. `Read diff` — run `<GATE_COMMAND>` in the foreground first (it reuses a
   matching stamp and prints `reusing passed`); then `git diff --stat` and
   changed files/ranges read once.
2. `Check correctness vs criteria` — every handoff acceptance criterion mapped to
   a test/observation; edge/error/state paths checked.
3. `Check quality` — readability and architecture always; security and
   performance only when the diff touches input boundaries, auth, SQL, deps,
   sync/async work, loops/fetching, or hot paths — otherwise record one
   `Security/performance: N/A — no governed surface` line and do not inspect
   them.
4. `Gate, tick, verdict, PR comment` — fix the first failed gate step; then in
   one adapter pass tick each proven acceptance criterion and post/edit the
   **Approved** comment with the gate stamp and plain-text full-gate rows
   (`[x]`, never Markdown task-list checkboxes).

Keep the list to these four items. Scope depth to the **Review lanes** below
rather than expanding the pass. Mark each item `done` the moment its concrete
output exists — never leave one `in_progress` while waiting on the user, CI, or
another tool; a review never blocks on an external wait.

## Review lanes

- **Compact (default)** — the four-item checklist. Do not read
  `REVIEW-REFERENCE.md`. This covers docs, copy, tests, scripts, refactors, and
  small feature changes.
- **Full** — only for risk-lane changes (migrations/schema, auth/permissions,
  payments/webhooks, deploy/key handling, public contracts such as APIs, events,
  or file formats), a diff over ~1000 changed lines, or a disputed finding. Run
  all five axes below and read `REVIEW-REFERENCE.md` **The Review Checklist**.
- **Route to human** — a diff over ~1000 changed lines that is not a single
  mechanical change (rename/delete/generated) or any risk-lane change gets a
  human risk-lane review; stop the agent pass at the size/risk boundary instead
  of expanding agent time. Split oversized changes first
  (`REVIEW-REFERENCE.md` → **Change Sizing**).
- **No loop** — collect all findings in one pass, fix them in one batch,
  re-check only the fixed findings, and rerun the gate once on the new HEAD; do
  not re-read files already in context.

## Overview

Multi-dimensional code review with quality gates. Every change gets reviewed
before merge — no exceptions. Review covers five axes: correctness, readability,
architecture, security, and performance.

**The approval standard:** Approve a change when it definitely improves overall
code health, even if it isn't perfect. Don't block a change because it isn't
exactly how you would have written it. If it improves the codebase and follows
the project's conventions, approve it.

## The Five-Axis Review

The compact lane evaluates correctness, readability, and architecture always,
plus security and performance only when the diff touches a governed surface. The
full lane evaluates all five axes with the prompts in `REVIEW-REFERENCE.md`
**The Review Checklist**.

1. **Correctness** — every acceptance criterion satisfied and proven; edge,
   error, and state paths handled; tests test real behavior; no off-by-one,
   race, or inconsistent state.
2. **Readability & simplicity** — clear names, straightforward flow, logical
   grouping, no clever tricks or dead code; fewer lines when possible;
   abstractions earn their complexity; bolted-on or repeated same-shape
   conditionals signal a missing model.
3. **Architecture** — follows existing patterns, clean boundaries and
   dependency direction, no duplication or feature logic in shared modules,
   appropriate abstraction, explicit type boundaries (question casts and silent
   fallbacks that hide invariants).
4. **Security** — untrusted input validated at boundaries, no secrets in
   code/logs, auth/RBAC on every route, parameterized SQL, encoded output,
   trusted dependencies, external data treated as untrusted.
5. **Performance** — evidence, not taste: name query count, payload size, or
   latency before calling something slow. Check N+1s, unbounded loops/fetching,
   sync work that should be async, needless re-renders, missing pagination,
   large hot-path objects.

## Structural Remedies

Flag the structural problem with the move that fixes it: a typed model or
dispatcher over a conditional chain, one flow over duplicate branches,
orchestration split from business logic, feature logic moved to its owner, the
canonical helper reused, an explicit type boundary, a pass-through wrapper
deleted, a helper extracted. Prefer the remedy that removes moving pieces over
one that spreads the same complexity around.

## Review Process

Work top to bottom in one pass; do not loop back over files already read. Read
the handoff acceptance criteria, then the tests in the diff, then the
implementation once. For "would the tests catch a regression?" inspect the
assertions; mutate one condition only when a narrow test runs in seconds. Before
reading the diff, run `<GATE_COMMAND>` in the foreground: it reuses a matching
Build stamp and prints `reusing passed` (cite that line; do not inspect the stamp
JSON or log yourself), otherwise it runs the steps and fails on the first
non-zero exit, warning, or step timeout. Fix the first failure and rerun from
step 1. Never delegate the review, never background it, never leave it running
at the end of a reply, and never re-run a passing check to confirm a finding.
Once the gate is green, tick the proven criteria and post or edit the Approved
comment in one adapter pass.

### Categorize findings

Before reporting a finding, check it against the callers, guards and tests that
reach the changed code, and drop it if they rule it out. Label defects that
already exist in the base separately from regressions this change introduces.
Zero findings is a valid result; do not invent one.

Label every comment with its severity so the author knows what's required vs
optional:

| Prefix | Meaning | Author Action |
| ------ | ------------------------------------ | -------------------------------------------------- |
| *(no prefix)* | Required change | Must address before merge |
| **Critical:** | Blocks merge | Security vulnerability, data loss, broken functionality |
| **Nit:** | Minor, optional | Author may ignore — formatting, style preferences |
| **Optional:** / **Consider:** | Suggestion | Worth considering but not required |
| **FYI** | Informational only | No action needed — context for future reference |

**Lead with what matters.** Order findings by leverage: correctness and security
first, then structural regressions and missed simplifications, then everything
else. Don't bury a real issue under cosmetic nits — a few high-conviction
comments beat a long list. If you have one structural problem and ten nits, the
structural problem *is* the review.

### Verify the verification

Check the author's verification story: what tests were run, did the build pass,
was the change tested manually, are there screenshots for UI changes, is there a
before/after comparison.

## The merge gate

The review ends with a verdict, not a merge. A change is mergeable only when
this review approves it with no Required findings, CI is green, and the user
explicitly approves the merge.

- **Findings open** — the verdict is **Request changes**, the findings stay in
  the handoff, and no status comment is posted yet.
- **No pull request yet** — ask the create gate first (`CLAUDE.md` → **Pull
  requests**). Once it exists, post the same `**Approved**` status comment and
  ask to merge.
- **All fixed** — re-check that each finding is closed and the full gate passed
  (all steps exited 0, zero warnings), update the pull request's status comment
  to `**Approved**` in place (`gh pr comment <n> --edit-last`), naming what
  changed since the last round. Edit the existing comment; never post a second
  status comment.
- **Every Approved comment shows the gate stamp and full-gate checklist** — the
  gate command, stamp HEAD + worktree digest, whether reused or run, and one
  plain-text `[x]` row per gate step with its exit code, in place, edited on
  later rounds, never omitted. Write each row as `[x] ...` with no bullet or
  list marker; never use Markdown task-list syntax (`- [x]` or `- [ ]`),
  because GitHub renders it as an interactive checkbox users can toggle:

  ```markdown
  ## Review — Approved

  [x] Full gate passed: <stack>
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

  A step row without `[x]`, a missing step row, or a comment without this block
  means the gate has not passed and the merge gate does not hold.
- **Ask to merge** — in one form: merge now (recommended when the gate holds)
  or hold, plus the optional **Ask me anything** field. Propose `gh pr merge <n>
  --squash --delete-branch` and stop.
- **Merge** — only after an explicit yes and only when the **Approved** comment
  carries every full-gate step row marked `[x]`. Never self-merge, and never
  treat a plan approval, a green check, or "LGTM" as merge approval.

## See Also

- For project-specific security and performance rules, read the consumer's
  overlay (`docs/agents/domain.md` and its linked guidance).
- For the CI gate and the human risk lane, read `docs/agents/review.md` when it
  exists.
- Read `REVIEW-REFERENCE.md` only in the full lane (risk-lane change, over
  ~1000 changed lines, disputed finding) or when the review needs change sizing,
  dependency review, manual-review cadence, the full checklist, or the
  rationalization/red-flag lists.

## Verification

**Ticket honesty:** every acceptance criterion is ticked only where its proof
exists; a done ticket has no unchecked criterion. Check every acceptance
criterion and the spec's decisions/out-of-scope against the diff and its tests:
an unmet, contradicted, or silently narrowed criterion is a Required finding.
Missing evidence is a Required finding.

After review is complete:

- [ ] All Critical issues are resolved
- [ ] All Required (no-prefix) changes are resolved or explicitly deferred with
      justification
- [ ] Full gate: `docs/agents/gate-runner.mjs` ran in order in the foreground
      and exited 0 with zero warnings, or a matching passed stamp was reused
      (stop at first failure or timeout)
- [ ] PR **Approved** comment shows the gate stamp and every full-gate step as
      plain-text `[x]`
- [ ] The verification story is documented (what changed, how it was verified)
- [ ] The PR status comment reads **Approved** — edited in place, never a second
      comment
- [ ] Merge approval requested in one form; `gh pr merge` waits for the explicit
      yes
- [ ] Dependency upgrades were reviewed against their changelog, isolated per
      package, and verified by a green suite with the lockfile diff reviewed

**Presumptive blockers:** surface and propose the simpler design for each of
these; escalate to Required only when the change actively makes structure worse:
a refactor that relocates complexity instead of reducing it; a change that
pushes a file past the size boundary with no decomposition; feature logic added
to a shared module; a near-duplicate of an existing canonical helper; a silent
fallback that hides an unclear invariant.
