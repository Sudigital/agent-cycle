---
name: to-spec
description: Turn the current conversation into a spec and publish it as a Spec page in the project tracker. Use when the deciding is done and the work spans more than one session.
disable-model-invocation: true
---

# To spec

Turn the conversation into one **spec** and publish it as a Spec page in the tracker. No interview: the deciding is done. If a decision is still open, run `skill://grill-with-docs` (single session) or `skill://wayfinder` (multi-session) first.

Read `GLOSSARY.md`, the ADRs in the area, and `docs/agents/tracker.md` — its **Artifact bodies → Spec page** section is the body template, and its **Operations** table is the interface. Load the tracker adapter skill before the first board call (worked example: `skill://notion-cli`). Keep the Task todo current: mark each step `in_progress` before starting and `done` as soon as its proof passes; run only in the foreground.

## Process

1. **Explore and settle the seams.** Explore the repo if the conversation has not. Use glossary vocabulary and respect ADRs. Name the highest existing seam at which the spec will be proven; one seam if one will do. Put the seams and the full drafted spec to the user in one `ask` form (recommendation: proceed, plus optional **Ask me anything**). This is a confirmation gate, not an interview. Nothing is written before the answer; the approved draft is published verbatim.
2. **Write the spec.** Conform to the Spec page body contract in `docs/agents/tracker.md`: every section present, every line traceable to a settled decision, nothing invented. Do not include file paths or code snippets that age quickly; the one exception is a prototype snippet that encodes a decision more precisely than prose (state machine, reducer, schema, type shape), trimmed to the decision-rich parts and marked as from a prototype. A fresh session must be able to pick up the work from the spec alone.
3. **Publish one Spec page.** Through the adapter, call `create` with `Task type: Spec` (in Notion), the approved body, a one- or two-sentence `Description`, and the adapter's `planned` role. Never open a second Spec page for the same work. Do not create a work ticket or branch; `skill://to-tickets` slices the spec, and Build cuts the branch per ticket. Report the new `<PREFIX>-<n>` and URL. Close the spec with `done` when its work ships or is abandoned.

For a change that fits one context window and needs no spec, skip this skill and run `skill://to-tickets` on the conversation directly. If the tracker adapter cannot run, stop: no branch, no `curl` fallback, no fabricated page.
