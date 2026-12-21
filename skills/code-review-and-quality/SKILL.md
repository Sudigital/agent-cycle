---
name: code-review-and-quality
description: Conducts multi-axis code review. Use before merging any change. Use when reviewing code written by yourself, another agent, or a human. Use when you need to assess code quality across multiple dimensions before it enters the main branch. Use when asked to review a diff or a pull request, even when the diff is pasted inline.
---

# Code Review and Quality

## Start and finish

Start: read the handoff per `skill://handoff`, compare its `HEAD` with `git rev-parse HEAD`; a mismatch means read `git diff --stat` and only the hunks that change the review. Do not read the previous transcript, the whole repository, or the ticket's whole history. Finish: overwrite the handoff with findings by severity, open risks, the verdict (**Approve** or **Request changes**), and the `gh pr checks` command. When every finding is fixed and the checks are green, update the pull request's status comment to `**Approved**` in place and ask the user for merge approval in one form, per **The merge gate** below. Never run `gh pr merge` without the explicit yes. If no pull request exists, do not push or open one either: ask first.

## Overview

Multi-dimensional code review with quality gates. Every change gets reviewed before merge — no exceptions. Review covers five axes: correctness, readability, architecture, security, and performance.

**The approval standard:** Approve a change when it definitely improves overall code health, even if it isn't perfect. Perfect code doesn't exist — the goal is continuous improvement. Don't block a change because it isn't exactly how you would have written it. If it improves the codebase and follows the project's conventions, approve it.

## The Five-Axis Review

Every review evaluates code across these dimensions:

### 1. Correctness

Does the code do what it claims to do?

- Does it satisfy every acceptance criterion on the ticket, and does the verification prove each one?
- Are edge cases handled (null, empty, boundary values)?
- Are error paths handled (not just the happy path)?
- Does it pass all tests? Are the tests actually testing the right things?
- Are there off-by-one errors, race conditions, or state inconsistencies?

### 2. Readability & Simplicity

Can another engineer (or agent) understand this code without the author explaining it?

- Are names descriptive and consistent with project conventions? (No `temp`, `data`, `result` without context)
- Is the control flow straightforward (avoid nested ternaries, deep callbacks)?
- Is the code organized logically (related code grouped, clear module boundaries)?
- Are there any "clever" tricks that should be simplified?
- **Could this be done in fewer lines?** (1000 lines where 100 suffice is a failure)
- **Are abstractions earning their complexity?** (Don't generalize until the third use case)
- Would comments help clarify non-obvious intent? (But don't comment obvious code.)
- Are there dead code artifacts: no-op variables (`_unused`), backwards-compat shims, or `// removed` comments?
- **Is a new conditional bolted onto an unrelated flow?** That's a design smell, not a nit — push the logic into its own helper, state, or policy instead of tangling an existing path.
- **Do repeated conditionals on the same shape appear?** They signal a missing model or dispatcher. A "temporary" branch is usually permanent debt.

### 3. Architecture

Does the change fit the system's design?

- Does it follow existing patterns or introduce a new one? If new, is it justified?
- Does it maintain clean module boundaries?
- Is there code duplication that should be shared?
- Are dependencies flowing in the right direction (no circular dependencies)?
- Is the abstraction level appropriate (not over-engineered, not too coupled)?
- **Does this refactor reduce complexity or just relocate it?** Count the concepts a reader must hold to follow the change. If a "cleaner" version leaves that count unchanged, it isn't cleaner — prefer the restructuring that makes whole branches, modes, or layers disappear over one that re-centralizes the same logic. Prefer deleting an abstraction to polishing it.
- **Is feature-specific logic leaking into a shared or general-purpose module?** Keep logic in its owning layer, reuse the existing canonical helper instead of a near-duplicate, and don't normalize architectural drift.
- **Are type boundaries explicit?** Question gratuitous `any`/`unknown`/optional/casts and silent fallbacks that paper over an unclear invariant — making the boundary explicit often makes the surrounding control flow simpler.

### 4. Security

Security review, inline: validate at every boundary, no secrets in code or logs, parameterized SQL only, auth/RBAC checked on every route, external data treated as untrusted. Does the change introduce vulnerabilities?

- Is user input validated and sanitized?
- Are secrets kept out of code, logs, and version control?
- Is authentication/authorization checked where needed?
- Are SQL queries parameterized (no string concatenation)?
- Are outputs encoded to prevent XSS?
- Are dependencies from trusted sources with no known vulnerabilities?
- Is data from external sources (APIs, logs, user content, config files) treated as untrusted?
- Are external data flows validated at system boundaries before use in logic or rendering?

### 5. Performance

Judge performance by evidence, not taste: name the query count, the payload size or the measured latency before calling something slow. Does the change introduce performance problems?

- Any N+1 query patterns?
- Any unbounded loops or unconstrained data fetching?
- Any synchronous operations that should be async?
- Any unnecessary re-renders in UI components?
- Any missing pagination on list endpoints?
- Any large objects created in hot paths?

## Structural Remedies

Flag the structural problem with the move that fixes it: a typed model or dispatcher over a conditional chain, one flow over duplicate branches, orchestration split from business logic, feature logic moved to its owner, the canonical helper reused, an explicit type boundary, a pass-through wrapper deleted, a helper extracted. Prefer the remedy that removes moving pieces over one that spreads the same complexity around.

## Review Process

Understand the intent and the spec, then read the tests before the implementation: they reveal intent and coverage. Answer "would the tests catch a regression?" by experiment, not by reading — invert one condition the change adds (drop a negation, swap `&&` for `||`), run the suite, restore the file. A mutation that stays green is a finding: name the missing test case. Then walk the implementation once with the five axes.

### Categorize findings

Before reporting a finding, check it against the callers, guards and tests that reach the changed code, and drop it if they rule it out. Label defects that already exist in the base separately from regressions this change introduces. Zero findings is a valid result; do not invent one.

Label every comment with its severity so the author knows what's required vs optional:

| Prefix | Meaning | Author Action |
|--------|---------|---------------|
| *(no prefix)* | Required change | Must address before merge |
| **Critical:** | Blocks merge | Security vulnerability, data loss, broken functionality |
| **Nit:** | Minor, optional | Author may ignore — formatting, style preferences |
| **Optional:** / **Consider:** | Suggestion | Worth considering but not required |
| **FYI** | Informational only | No action needed — context for future reference |

This prevents authors from treating all feedback as mandatory and wasting time on optional suggestions.

**Lead with what matters.** Order findings by leverage: correctness and security first, then structural regressions and missed simplifications, then everything else. Don't bury a real issue under cosmetic nits — a few high-conviction comments beat a long list. If you have one structural problem and ten nits, the structural problem *is* the review.

### Verify the verification

Check the author's verification story:

```
- What tests were run?
- Did the build pass?
- Was the change tested manually?
- Are there screenshots for UI changes?
- Is there a before/after comparison?
```

## The merge gate

The review ends with a verdict, not a merge. A change is mergeable only when this review approves it with no Required findings, CI is green, and the user explicitly approves the merge.

- **Findings open** — the verdict is **Request changes**, the findings stay in the handoff, and no status comment is posted yet.
- **No pull request yet** — ask the create gate first (`CLAUDE.md` → **Pull requests**). Once it exists, post the same `**Approved**` status comment and ask to merge.
- **All fixed** — re-check that each finding is closed and the gate is green, update the pull request's status comment to `**Approved**` in place (`gh pr comment <n> --edit-last`), naming what changed since the last round. Edit the existing comment; never post a second status comment.
- **Ask to merge** — in one form: merge now (recommended when the gate holds) or hold, plus the optional **Ask me anything** field. Propose `gh pr merge <n> --squash --delete-branch` and stop.
- **Merge** — only after an explicit yes. Never self-merge, and never treat a plan approval, a green check, or "LGTM" as merge approval.

## See Also

- For project-specific security and performance rules, read the consumer's overlay (`docs/agents/domain.md` and its linked guidance).
- For the CI gate and the human risk lane, read `docs/agents/review.md` when it exists.
- Review `git diff` once; findings land on the PR when one exists, otherwise in the handoff doc.
- Read `REVIEW-REFERENCE.md` only when the review needs change sizing, dependency review, manual-review cadence, the full checklist, or the rationalization/red-flag lists.

## Verification

**Ticket honesty:** every plan step is ticked only where its proof exists; a done ticket has no unchecked step. Missing evidence is a Required finding.

After review is complete:

- [ ] All Critical issues are resolved
- [ ] All Required (no-prefix) changes are resolved or explicitly deferred with justification
- [ ] Tests pass
- [ ] Build succeeds
- [ ] The verification story is documented (what changed, how it was verified)
- [ ] The PR status comment reads **Approved** — edited in place, never a second comment
- [ ] Merge approval requested in one form; `gh pr merge` waits for the explicit yes
- [ ] Dependency upgrades were reviewed against their changelog, isolated per package, and verified by a green suite with the lockfile diff reviewed

**Presumptive blockers:** surface and propose the simpler design for each of these; escalate to Required only when the change actively makes structure worse: a refactor that relocates complexity instead of reducing it; a change that pushes a file past the size boundary with no decomposition; feature logic added to a shared module; a near-duplicate of an existing canonical helper; a silent fallback that hides an unclear invariant.
