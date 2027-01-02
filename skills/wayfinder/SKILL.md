---
name: wayfinder
description: Plan a huge chunk of work (more than one agent session can hold) as a shared local map of decision files under docs/planning/<effort-slug>/, and resolve them one at a time until the way to the destination is clear.
disable-model-invocation: true
---

A loose idea too big for one agent session, wrapped in fog: the route from here to the **destination** is not visible yet. Wayfinding charts that route as a **shared map** of local files under `docs/planning/<effort-slug>/`, then works its **decision files** one at a time until the way is clear. The destination can be a spec, a locked decision, or a change made in place.

## Prerequisites

Read `docs/agents/planning.md` (**Layout**, **Map**, **Decision file**) before the first write; it owns `MAP.md`, decision file bodies, blocking, claims, frontier, and resolution. This skill owns how to chart and work the map. No tracker adapter and no board calls: wayfinder writes only under `docs/planning/<effort-slug>/`. Keep the todo list live: mark the active item `in_progress` before starting and `done` when it finishes; run file reads and writes in the foreground.

## Plan, don't do

Wayfinder is **planning**: every decision resolves a decision, and the map is done when nothing is left to decide before someone builds. The pull to just do the work is usually the signal you have reached the edge of the map and should hand off. An effort may override this in the map's **Notes** to carry execution into the map itself; absent that, produce decisions, not deliverables.

## Refer by name

Every map and decision is a file with a **title**. In everything the human reads, refer to it by title, never a bare number or slug; the file path rides inside the link.

## The map

The map is one file, `docs/planning/<effort-slug>/MAP.md` — an **index**, not a store. It carries Destination, Notes, Decisions so far, Not yet specified, and Out of scope (the exact body is in `docs/agents/planning.md`). Open decisions are not listed on it: they are the numbered decision files beside it. A decision lives in exactly one place, its decision file; the map only gists and links it.

## Decision types

Every decision file is **HITL** (worked with a human who speaks for themselves) or **AFK** (agent alone). Its first lines carry `Type: research | prototype | grilling | task`; the body never states the type, so read the line.

- **Research** (AFK): reading docs, third-party APIs, or local knowledge to surface a fact a decision waits on. Resolve it directly with a read-only research pass; capture findings on the decision file. It always blocks the grilling decision where the findings are discussed. Use when knowledge outside the working directory is required.
- **Prototype** (HITL): build a small throwaway prototype/spike to settle how something should look or behave, link it from the decision file, and let the human choose. Never pick the winner for them.
- **Grilling** (HITL): conversation, the default case. Call `skill://grilling` and `skill://domain-modeling`.
- **Task** (HITL or AFK): manual work that must happen before a decision can be made — access, provisioning, moving data so its shape can be seen. It earns its place by unblocking a decision, not by delivering the destination. The agent drives it alone where it can; otherwise hand the human a precise checklist. The answer records facts later decisions depend on.

## Fog of war

The map is deliberately incomplete: don't chart what you can't yet see. Beyond live decisions lies **fog** — decisions you can tell are coming but can't yet phrase, because they hang on open questions. Resolving a decision clears fog ahead of it, graduating specifiable patches into fresh decision files. Record fog under **Not yet specified**; it is in scope, just not sharp enough to write down.

**Fog or decision?** The test is whether you can state the question precisely now, not whether you can answer it now. Write a decision file when sharp (even if blocked); leave it under Not yet specified when you can't phrase it sharply. Don't pre-slice fog into decision-sized pieces; one patch may graduate into several decisions or none. Not yet specified excludes Decisions so far, live decisions, and Out of scope.

## Out of scope

Fog gathers only toward the destination. Work beyond it is **out of scope**, not fog: it never graduates. Record it under **Out of scope** with the gist and why, linking any closed decision. Out-of-scope work stays out of Decisions so far (the route actually walked); it returns only if the destination is redrawn, as a fresh effort. When an existing decision turns out to sit past the destination, close it and note it under Out of scope.

## Invocation

Two modes. Either way, **never resolve more than one decision per session**, except research decisions.

### Chart the map

User invokes with a loose idea.

1. **Name the destination.** Call `skill://grilling` and `skill://domain-modeling` to pin down what the map is finding its way to; the destination fixes scope, so settle it first.
2. **Map the frontier.** Grill breadth-first across the whole space to surface open decisions and takeable first steps. If no fog surfaces (route already clear, journey fits one session), stop and ask the user how to proceed instead of charting a map.
3. **Create the map** at `docs/planning/<effort-slug>/MAP.md`, filling Destination, Notes, Not yet specified, and Out of scope; Decisions so far starts empty.
4. **Create specifiable decision files** as `NNNN-<slug>.md` beside the map, then wire `Blocked by:` numbers in a second pass (files need numbers first). Everything not yet specifiable stays in fog.
5. **Resolve research decisions directly.** Take each `research` decision as its own todo item, one at a time: run a read-only research pass, capture findings under `## Resolution`, set `Status: done`, and update the map before the next. If code is needed, use a throwaway `research/<name>` branch and open no PR.
6. Stop: charting is one session's work; it hand-resolves nothing.

### Work through the map

User invokes with an effort slug or map path; a decision file is optional.

1. Load the **map** only, not every decision file.
2. Choose a decision: the named one, otherwise the first frontier file (lowest number). If none remain, ask the user how to turn Not yet specified into decision files; the map is not done until it is empty. **Claim it** by setting `Owner:` before any work.
3. Resolve it as its `Type:` line says. **Zoom as needed**: read related or closed decision files on demand; call skills the map's Notes names. If in doubt, call `skill://grilling` and `skill://domain-modeling`.
4. Record the resolution in the decision file (`Status: done`, append `## Resolution`), then update the map's `## Decisions so far` and `## Not yet specified`.
5. Add newly surfaced decision files, graduate fog, and rule out anything now beyond the destination. If the decision invalidates other parts of the map, update or close those files.

The user may run unblocked decision files in parallel, so expect other sessions editing `docs/planning/<effort-slug>/` concurrently.

## Finish

A cleared map is decisions, not a build plan. Hand off to `skill://to-spec` to collapse the map into `docs/planning/<effort-slug>/spec.md`, then `skill://to-tickets` to slice that spec into tracker work tickets. Do not start implementation from inside a wayfinder session.
