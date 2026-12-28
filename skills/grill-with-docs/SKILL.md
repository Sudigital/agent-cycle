---
name: grill-with-docs
description: A relentless interview that sharpens a plan, writes GLOSSARY.md and docs/adr/ locally in the repo, and hands the settled plan to to-spec/to-tickets.
disable-model-invocation: true
---

# Grill with docs

Runs **Plan**: one-session planning that locks requirements and the local paper trail. It creates no tracker page and cuts no branch; `skill://to-spec` publishes the spec page and `skill://to-tickets` slices it into work tickets.

## Start

Read `GLOSSARY.md` and load `skill://grilling` and `skill://domain-modeling`; they own the interview and the paper trail. If the branch names `<TICKET>` and `$TMPDIR/<ticket>-handoff.md` exists, read it per `skill://handoff` and continue from its next command. Initialize the cycle todos: `Plan`, `Task`, `Build`, `Verify`, `Reset`, with one todo per interview round plus "docs + ADR approved" in `Plan`. Update the list before every round: mark the active item `in_progress` first and `done` the moment the answer settles it; keep the work in the foreground.

## 1. Interview

Run `skill://grilling` — design tree, frontier rounds, one `ask` form per round, recommendation preselected. The plan must end up naming the goal and non-goals, files/workspaces, contracts that move, the test that proves it, and the rollback (or why none is needed), plus the material `skill://to-spec` will record. Nothing replaces the grilling discipline.

## 2. Paper trail locally

Run `skill://domain-modeling`; write into the repo as the tree settles, not in a batch:

- **Vocabulary** → `GLOSSARY.md` the moment a term resolves. Vocabulary only: no implementation detail, spec, or scratch notes.
- **Decisions** → `docs/adr/NNNN-kebab-title.md` only when hard to reverse, surprising without context, and a real trade-off; next number, never reused, with the sections `domain-modeling` requires and a row in `docs/adr/README.md`.
- **Everything else** stays in the conversation for `to-spec`; most decisions do not earn an ADR.

## 3. Approval gate

One `ask` form carrying the plan, the ADR list (number, title, one-line decision), the glossary terms written, and optional **Ask me anything**. Recommendation: proceed. No tracker page or branch before the answer.

## 4. Hand off

After approval, run `skill://to-spec` in the same conversation to publish one Spec page, then `skill://to-tickets` to create the vertical-slice work tickets with blocking edges. For a single-session change that needs no spec page, `skill://to-tickets` can slice this conversation directly. Do not start Build until a work ticket exists and its branch is cut.
