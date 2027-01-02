---
name: to-spec
description: Turn the current conversation or a wayfinder map into one spec file under docs/planning/<effort-slug>/spec.md. Use when the deciding is done and the work spans more than one session.
disable-model-invocation: true
---

# To spec

Turn the conversation (or a cleared wayfinder map) into one **spec** and write it to `docs/planning/<effort-slug>/spec.md` in the repo. No interview: the deciding is done. If a decision is still open, run `skill://grill-with-docs` (single session) or `skill://wayfinder` (multi-session) first.

Read `GLOSSARY.md`, the ADRs in the area, and `docs/agents/planning.md` — its **Spec** section is the body contract, and **Layout** owns the folder layout. Nothing here writes to the tracker; `skill://to-tickets` publishes the work tickets.

## Process

1. **Explore and settle the seams.** Explore the repo if the conversation has not. Use glossary vocabulary and respect ADRs. Name the highest existing seam at which the spec will be proven; one seam if one will do. Put the seams and the full drafted spec to the user in one `ask` form (recommendation: proceed, plus optional **Ask me anything**). This is a confirmation gate, not an interview. Nothing is written before the answer; the approved draft is written verbatim.
2. **Write the spec.** Conform to the Spec body contract in `docs/agents/planning.md`: every section present, every line traceable to a settled decision, nothing invented. Do not include file paths or code snippets that age quickly; the exception is a prototype snippet that encodes a decision more precisely than prose (state machine, reducer, schema, type shape), trimmed to the decision-rich parts and marked as from a prototype. A fresh session must be able to pick up the work from the spec alone.
3. **Write one spec file.** Create or edit `docs/planning/<effort-slug>/spec.md` after the approval gate; no tracker page, no branch. If the file exists, read it and update it in place rather than opening a second spec for the same effort. When the spec comes from a wayfinder map, collapse `MAP.md` and its resolved decision files into the spec; the map stays as the decision record. Report the spec path. Do not create a work ticket or branch; `skill://to-tickets` slices the spec, and Build cuts the branch per ticket.

For a change that fits one context window and needs no spec, skip this skill and run `skill://to-tickets` on the conversation directly.
