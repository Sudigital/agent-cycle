---
name: tdd
description: Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests.
---

# Test-Driven Development

TDD is the red → green loop. This skill is the reference that makes that loop produce tests worth keeping: what a good test is, where tests go, the anti-patterns, and the rules of the loop.

When exploring the codebase, read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain language, and respect the ADRs in `docs/adr/` for the area you're touching.

## Start and finish

Start: read the handoff if the session has one, then read the work ticket once through the tracker adapter and the local spec file its `## Parent` names under `docs/planning/<effort-slug>/spec.md` if they are not already in context — `What to build` and `Acceptance criteria` are the contract and test list; the spec carries the decisions and out of scope. Run the handoff's **Next command** when its `HEAD` matches; otherwise read only what the next step names. Keep the Build todo current: one item per red→green slice, marked `in_progress` before the failing test and `done` immediately after the implementation and proof pass. Run the touched stack's gate script (`<GATE_COMMAND>`) and tick each acceptance criterion through the adapter as its proof lands; its passed stamp under `<git-dir>/agent-cycle-gate-<stack>.json` lets Verify reuse the gate when HEAD, worktree digest, and steps still match.

## What a good test is

Tests verify behavior through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification: "user can checkout with valid cart" tells you exactly what capability exists, and it survives refactors because it doesn't care about internal structure.

Read [tests.md](tests.md) for test examples or [mocking.md](mocking.md) for mocking only when the loop is stuck or a mock decision is unclear; the rules below are the whole loop.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behavior without reaching inside. Tests live at seams, never against internals.

**Test only at pre-agreed seams.** Before writing any test, write down the seams under test and confirm them with the user. No test is written at an unconfirmed seam. You can't test everything, so agreeing the seams up front is how testing effort lands on the critical paths and complex logic instead of every edge case.

Ask: "What's the public interface, and which seams should we test?" Give each proposed seam a one-line note on what it catches and what it misses.

The seams are settled in Plan and recorded in the spec. Do not re-negotiate them mid-run: a seam that turns out wrong is a plan change, and the plan is what gets re-approved. When the shape of the interface is itself in question, read `skill://codebase-design` and settle module, interface, depth, seam, adapter, leverage, and locality with the user first.

The acceptance criteria are the test list: each observable condition gets at least one test at an agreed seam, added as its own red → green slice. A criterion that cannot be tested is a plan problem; re-approve it instead of writing a vacuous test.

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor but behavior hasn't changed.
- **Tautological**: the assertion recomputes the expected value the way the code does (`expect(add(a, b)).toBe(a + b)`, a snapshot derived by hand the same way, a constant asserted equal to itself), so it passes by construction and can never disagree with the code. Expected values must come from an independent source of truth: a known-good literal, a worked example, the spec.
- **Horizontal slicing**: writing all tests first, then all implementation. Bulk tests verify _imagined_ behavior: you test the _shape_ of things rather than user-facing behavior, the tests go insensitive to real changes, and you commit to test structure before understanding the implementation. Work in **vertical slices** instead: one test → one implementation → repeat, each test a **tracer bullet** that responds to what the last cycle taught you.

## Rules of the loop

- **Red before green.** Write the failing test first, watch it fail for the right reason (not a bad import, fixture, or environment), then only enough code to pass it. Don't anticipate future tests or add speculative features.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Tick as you land.** Tick the work ticket's acceptance criterion through the tracker adapter (`tick`) in the session where its proof passes, not in a batch at the end. A fix found in review appends to the same ticket's criteria; it does not start a second ticket.
- **Refactor in Build, after green.** Clean up with the test passing, then move on; Verify reports findings and does not rewrite the change.
