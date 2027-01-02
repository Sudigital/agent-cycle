---
name: to-tickets
description: Break a plan, spec file, or the current conversation into vertical-slice tickets with blocking edges, and publish them to the tracker.
disable-model-invocation: true
---

# To Tickets

Break a plan, spec file, or conversation into **tickets**: tracer-bullet vertical slices, each declaring the tickets that block it, published through the tracker adapter. This is the only skill that publishes to the tracker; the wayfinder map/decisions and the `to-spec` spec under `docs/planning/<effort-slug>/` are local input.

Read `docs/agents/tracker.md` — its **Artifact body → Work ticket** section owns the body template, **Operations** the interface, and **Lifecycle** the status flow; `docs/agents/planning.md` owns the local planning docs. Load the tracker adapter skill before the first board call (worked example: `skill://notion-cli`). If no tracker is configured, stop and tell the user to configure it.

## Process

1. **Gather context.** Work from the conversation and any local planning files under `docs/planning/<effort-slug>/` (for example `spec.md`, `MAP.md`, decision files). If given a reference (spec file path, tracker page id, URL, or ticket id), read the local file directly or fetch the tracker page through the adapter. Read `GLOSSARY.md` and the ADRs in the area; use the project's vocabulary in every title and body.
2. **Explore if needed.** Look for prefactoring that makes the change easy first. "Make the change easy, then make the easy change."
3. **Draft vertical slices.**
   - Each slice is a narrow but complete path through every layer (schema, API, UI, tests): vertical, not a horizontal layer slice.
   - A completed slice is demoable or verifiable on its own and fits one context window.
   - Prefix/prefactoring comes first in the order.
   - Give each ticket its blocking edges: the tickets that must finish before it starts; no blockers means start immediately.
   - **Wide refactor exception:** one mechanical change whose blast radius breaks thousands of sites at once cannot land green as a vertical slice. Sequence it **expand-contract**: add the new form beside the old (expand), migrate call sites in batches each blocked by the expand (keeping CI green batch to batch), then delete the old form in a ticket blocked by every batch. Never combine migration and deletion in one ticket.
4. **Quiz the user.** Present a numbered list: **Title**, **Blocked by**, **What it delivers** (the demoable behaviour). Ask whether granularity is right, blocking edges only gate genuine dependencies, and any tickets should merge or split. Iterate until approved. Nothing is written before the answer. Approving the breakdown never authorizes a tracker write; the target confirmation in step 6 still applies.
5. **Resolve target (read-only).** Resolve any tracker page id, URL, or `<PREFIX>-<n>` ticket reference in the prompt through the adapter: `read` by page id or URL, `find` by ticket reference or title fragment. If no reference is supplied, `find` by the proposed slice title or work summary. `find` and `read` are the only tracker calls allowed before confirmation; an unresolved prompt reference stops the run with the failed lookup reported and a request for a corrected reference, never a fallback to `create`.
6. **Confirm target.** Before any tracker write, ask one `ask` form per confirmation round listing every planned slice with its target — an existing page id, title, status, and URL, or "create new" — with the recommendation preselected and one optional free-text question field. A resolved prompt reference is the current candidate and preselects "use existing"; with no reference and a `find` match, preselect the best match; otherwise preselect "create new". The form still asks even when the prompt supplied an id or there is no existing candidate. No tracker write happens before the answer; a later target change requires a fresh confirmation.
   - **Use existing.** Read the full page before editing; update or reuse that page without calling `create` for it.
   - **Create new.** Call `create` once per approved new page. Leave a prompt-supplied page untouched and do not link it unless the confirmation states that relationship.
7. **Publish.** Call `create` through the adapter in dependency order, blockers first, so edges reference real ids. One page per ticket, never a combined page. Use the approved Work ticket body verbatim (template in `docs/agents/tracker.md`), name the local spec file as `## Parent` when the source is `docs/planning/<effort-slug>/spec.md`, and set the adapter's `planned` role. Omit `## Blocked by` when the tracker records native edges. Link each ticket as a child of the local spec's effort only by naming the spec path in `## Parent`; the spec file is never a tracker page and its tracker page is never created here. Reuse the existing targets or create only the new targets approved in step 6; never open a second ticket for the same slice.

Acceptance criteria are observable and fail at the base commit: name the observation that would show each false. Avoid file paths and code snippets except a prototype snippet that encodes a decision more precisely than prose, trimmed to the decision-rich parts.

Report created ids, titles, URLs, and blocking edges, naming which existing pages were reused and which new pages were created. Stop: publishing is the deliverable; working the tickets belongs to another session.

## Frontier

Work the **frontier** (open tickets with every blocker done, first in the local spec's or map's order); the tracker's **Lifecycle** and adapter's frontier rules define claim, build, and close. `skill://tdd` builds one frontier ticket.
