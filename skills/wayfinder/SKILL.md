---
name: wayfinder
description: Plan a huge chunk of work (more than one agent session can hold) as a shared map of decision tickets on the tracker, and resolve them one at a time until the way to the destination is clear.
disable-model-invocation: true
---

A loose idea too big for one agent session, wrapped in fog: the route from here to the **destination** is not visible yet. Wayfinding charts that route as a **shared map** on the repo's tracker, then works its **decision tickets** one at a time until the way is clear. The destination can be a spec, a locked decision, or a change made in place.

## Prerequisites

Read `docs/agents/tracker.md` (**Operations**, **Artifact bodies → Map page and decision tickets**, **Lifecycle**) and load the tracker adapter skill before the first board call (worked example: `skill://notion-cli`). The interface owns map and ticket bodies, blocking convention, claims, frontier, and resolution format; this skill owns how to chart and work the map. If no tracker is configured, stop and tell the user to configure it rather than inventing a local store. Keep the todo list live for every step: mark the active item `in_progress` before starting and `done` immediately when it finishes; run in the foreground and never leave background agents or jobs running.

## Plan, don't do

Wayfinder is **planning**: every ticket resolves a decision, and the map is done when nothing is left to decide before someone builds. The pull to just do the work is usually the signal you have reached the edge of the map and should hand off. An effort may override this in the map's **Notes** to carry execution into the map itself; absent that, produce decisions, not deliverables.

## Refer by name

Every map and ticket is a tracker page with a **name** (title). In everything the human reads, refer to it by name, never a bare id, number, or slug; the id and URL ride inside the link.

## The map

The map is one tracker page — an **index**, not a store. It carries Destination, Notes, Decisions so far, Not yet specified, and Out of scope (the exact body is in `docs/agents/tracker.md`). Open tickets are not listed on it: they are the map's open child pages, found by the frontier query. A decision lives in exactly one place, its child ticket; the map only gists and links it.

## Ticket types

Every ticket is **HITL** (worked with a human who speaks for themselves) or **AFK** (agent alone). Its first body line is `Type: research | prototype | grilling | task`; the body never states the type, so read the line.

- **Research** (AFK): reading docs, third-party APIs, or local knowledge to surface a fact a decision waits on. Resolved in the foreground by a read-only research pass in a fresh context (a subagent only when its result is consumed in this step); capture findings on the ticket. It always blocks the grilling ticket where the findings are discussed. Use when knowledge outside the working directory is required.
- **Prototype** (HITL): build a small throwaway prototype/spike to settle how something should look or behave, link it from the ticket, and let the human choose. Never pick the winner for them.
- **Grilling** (HITL): conversation, the default case. Call `skill://grilling` and `skill://domain-modeling`.
- **Task** (HITL or AFK): manual work that must happen before a decision can be made — access, provisioning, moving data so its shape can be seen. It earns its place by unblocking a decision, not by delivering the destination. The agent drives it alone where it can; otherwise hand the human a precise checklist. The answer records facts later tickets depend on.

## Fog of war

The map is deliberately incomplete: don't chart what you can't yet see. Beyond live tickets lies **fog** — decisions you can tell are coming but can't yet phrase, because they hang on open questions. Resolving a ticket clears fog ahead of it, graduating specifiable patches into fresh tickets. Record fog under **Not yet specified**; it is in scope, just not sharp enough to ticket.

**Fog or ticket?** The test is whether you can state the question precisely now, not whether you can answer it now. Ticket when sharp (even if blocked); Not yet specified when you can't phrase it sharply. Don't pre-slice fog into ticket-sized pieces; one patch may graduate into several tickets or none. Not yet specified excludes Decisions so far, live tickets, and Out of scope.

## Out of scope

Fog gathers only toward the destination. Work beyond it is **out of scope**, not fog: it never graduates. Record it under **Out of scope** with the gist and why, linking any closed ticket. Out-of-scope work stays out of Decisions so far (the route actually walked); it returns only if the destination is redrawn, as a fresh effort. When an existing ticket turns out to sit past the destination, close it and note it under Out of scope.

## Invocation

Two modes. Either way, **never resolve more than one ticket per session**, except research tickets.

### Chart the map

User invokes with a loose idea.

1. **Name the destination.** Call `skill://grilling` and `skill://domain-modeling` to pin down what the map is finding its way to; the destination fixes scope, so settle it first.
2. **Map the frontier.** Grill breadth-first across the whole space to surface open decisions and takeable first steps. If no fog surfaces (route already clear, journey fits one session), stop and ask the user how to proceed instead of charting a map.
3. **Create the map** through the adapter with its map marker (Notion: `Task type: Map`), filling Destination, Notes, Not yet specified, and Out of scope; Decisions so far starts empty.
4. **Create specifiable tickets** as child pages of the map, then wire blocking edges in a second pass (pages need ids first). Use real ids, never placeholder `#<n>`, which auto-links to an unrelated page. Everything not yet specifiable stays in fog.
5. **Resolve research tickets in the foreground.** Take each `research` ticket as its own todo item, one at a time: run a read-only research pass in a fresh context, capture findings on the ticket, and mark the todo done before the next. Never run research subagents in the background. If code is needed, use a throwaway `research/<name>` branch and open no PR.
6. Stop: charting is one session's work; it hand-resolves nothing.

### Work through the map

User invokes with a map (URL or id); a ticket is optional.

1. Load the **map** only, not every ticket body.
2. Choose a ticket: the named one, otherwise the first frontier ticket. If none remain, ask the user how to turn Not yet specified into tickets; the map is not done until it is empty. **Claim it** through the adapter before any work.
3. Resolve it as its `Type:` line says. **Zoom as needed**: fetch related or closed ticket bodies on demand; call skills the map's Notes names. If in doubt, call `skill://grilling` and `skill://domain-modeling`.
4. Record the resolution through the adapter (answer comment, ticket `done`, map Decisions so far updated from the map's full body).
5. Add newly surfaced tickets, graduate fog, and rule out anything now beyond the destination. If the decision invalidates other parts of the map, update or delete those tickets.

The user may run unblocked tickets in parallel, so expect other sessions editing the tracker concurrently.

## Finish

A cleared map is decisions, not a build plan. Hand off to `skill://to-spec` to collapse the map into one Spec page, then `skill://to-tickets` to slice that spec into work tickets. Do not start implementation from inside a wayfinder session.
