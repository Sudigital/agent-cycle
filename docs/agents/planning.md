# Planning docs

Local record for planning that is too big for one conversation or session.
Files live in the repository under `docs/planning/<effort-slug>/`; nothing here
is a tracker page. Only `skill://to-tickets` writes to the tracker, and it reads
these files as its input. The tracker work ticket template stays in
`docs/agents/tracker.md`.

## Layout

```
docs/planning/<effort-slug>/
├── MAP.md              ← wayfinder index, when the effort was charted
├── 0001-<slug>.md      ← one wayfinder decision file per decision
├── 0002-<slug>.md
└── spec.md             ← to-spec spec, when one is needed
```

`<effort-slug>` is lowercase kebab-case and stable for the effort. One folder
per effort; never create a second folder or spec for the same work.

## Map (`wayfinder`)

`MAP.md` is an index, not a store. Its body carries, in order:

- `## Destination` — what the effort is finding its way to; fixes scope.
- `## Notes` — constraints, overrides, and skills the map's work must call.
- `## Decisions so far` — one line per resolved decision: its title, a link to
  the decision file, and a gist. Empty when the map is created.
- `## Not yet specified` — fog: decisions known to be coming but not sharp
  enough to write down yet.
- `## Out of scope` — work beyond the destination, with why and a link when it
  came from a closed decision.

A decision lives in exactly one place, its decision file; the map only gists
and links it.

## Decision file (`wayfinder`)

One file per decision, sized to one session, numbered `NNNN-<slug>.md` (next
number, never reused). Its first lines are:

```text
Type: research | prototype | grilling | task
Status: open | done
Blocked by: 0001, 0003
Owner: <name>
```

`Blocked by` lists decision-file numbers (`None` when unblocked); `Owner` is
optional and marks a claim. The body follows:

- `# <title>` — the decision title, plain.
- `## Question` — the decision to settle.
- `## Resolution` — the answer, appended when the decision resolves.

A decision file is unblocked when every listed blocker is `Status: done`. The
frontier is the open file with no `Owner` and no open blockers, lowest number
first. Claim it by setting `Owner:` before any work. Resolve it by setting
`Status: done`, appending `## Resolution`, and updating `MAP.md` `## Decisions
so far` and `## Not yet specified`. Never rewrite a closed decision; a decision
that invalidates it opens a fresh file and notes the link.

## Spec (`to-spec`)

`spec.md` carries, in order:

- `## Problem Statement`
- `## Solution`
- `## User Stories`
- `## Implementation Decisions`
- `## Testing Decisions`
- `## Out of Scope`
- `## Further Notes`

One `spec.md` per effort, written after its seam + draft approval gate and
edited in place when an approved decision changes. `skill://to-tickets` reads
it and names it by title and path in each work ticket's `## Parent`; the spec
itself is never a tracker page. Do not include file paths or code snippets that
age quickly; the exception is a prototype snippet that encodes a decision more
precisely than prose, trimmed to the decision-rich parts and marked as from a
prototype.
