# Tracker interface

One tracker page per artifact: a **spec** page, a **map** page, or a **work
ticket**. This page is the interface the skills code against; an adapter supplies
the transport. The worked example is [`adapters/notion/`](../../adapters/notion/SKILL.md).
The implementation is always an agent skill, never a shell script: no `curl`
fallback, no second client.

The pipeline is `grill-with-docs` (or `wayfinder`) → `to-spec` → `to-tickets` →
Build → Verify → Done. `to-spec` and `to-tickets` publish pages through the
adapter; Build works one frontier work ticket at a time on its branch.

## Configuration

The consumer sets these in `CLAUDE.md` or its environment:

| Name                    | Meaning                          | Example                                          |
| ----------------------- | -------------------------------- | ------------------------------------------------ |
| `<TICKET_PREFIX>`       | Human-readable page prefix       | `AC`                                             |
| `<TRACKER_DATA_SOURCE>` | Board or data-source identifier  | an environment variable name, never a literal id |
| `<BASE_BRANCH>`         | Branch work tickets are cut from | `main` or `dev`                                  |

## Work marker

A tracker page is `<PREFIX>-<n>`. A **work ticket** adds the branch marker:
`<type>/<PREFIX>-<n>`, cut from `origin/<BASE_BRANCH>`. No stamp file. A
resumed session reads the branch and keys the handoff as
`$TMPDIR/<ticket>-handoff.md`. A spec or map page keeps its `<PREFIX>-<n>` id so
tickets, branches, and PRs resolve to it, but it has no branch of its own.

## Operations

Every adapter implements these. Names are stable; payload shapes are the
adapter's business.

| Operation     | Input                                                                         | Result                             |
| ------------- | ----------------------------------------------------------------------------- | ---------------------------------- |
| `find`        | title fragment, ticket reference, or page id                                  | candidates: id, title, status, url |
| `read`        | page id                                                                       | properties, body, comments         |
| `create`      | title, type, priority, effort, points, description, body, parent?, blockedBy? | the page                           |
| `appendBody`  | page id, Markdown                                                             | section appended to the body       |
| `replaceBody` | page id, full Markdown                                                        | body replaced (read it first)      |
| `appendPlan`  | page id, ordered checklist items                                              | checklist appended                 |
| `tick`        | page id, checklist item                                                       | item checked                       |
| `comment`     | page id, Markdown                                                             | comment appended                   |
| `setStatus`   | page id, canonical status                                                     | new status                         |
| `claim`       | page id, assignee                                                             | page assigned                      |
| `archive`     | page id                                                                       | page archived, never deleted       |

`replaceBody` replaces the whole body; never pass a partial body to it — read
the page with `read` first. `appendBody`/`appendPlan` append; they never replace.
`tick` checks one acceptance criterion (or checklist item) on a work ticket.

Approval gates: `grill-with-docs` writes only local docs; `to-spec`'s gate
approves the seams and drafted spec; `to-tickets` has two gates — its breakdown
quiz approves the vertical slice breakdown, and its target confirmation approves
every slice's existing-versus-new tracker target before any write. The target
gate resolves a prompt-supplied page id, URL, or ticket reference as the current
candidate; `find` and `read` are the only tracker calls allowed before it, and no
write happens until the user answers. Neither `to-tickets` gate waives the other.
`create` writes the approved spec or ticket body verbatim; nothing is published
to the tracker before its gates.

## Canonical statuses

The adapter maps these six roles; the stored label is its own.

| Role          | Used when                                         |
| ------------- | ------------------------------------------------- |
| `backlog`     | not started or needs triage                       |
| `planned`     | approved, specified, ready for Build              |
| `in-progress` | Build started                                     |
| `review`      | change open for review                            |
| `done`        | merged, resolved, or otherwise complete           |
| `blocked`     | waiting on a dependency, decision, or information |

Adapters may expose extra states; the cycle depends only on these six. The
worked Notion mapping is [`adapters/notion/triage.md`](../../adapters/notion/triage.md).

## Artifact bodies

### Spec page (`to-spec`)

`Task type: Spec`. `Description` is one or two sentences naming the problem and
the fix. The body is the spec verbatim, in this order:

- `## Problem Statement` — the problem from the user's perspective.
- `## Solution` — the solution from the user's perspective.
- `## User Stories` — a long, numbered list of `As an <actor>, I want a <feature>, so that <benefit>` lines covering every aspect.
- `## Implementation Decisions` — modules and interfaces that change, technical
  clarifications, architecture, schema, API contracts, interactions.
- `## Testing Decisions` — what makes a good test here, modules tested, prior
  art.
- `## Out of Scope` — what is deliberately excluded.
- `## Further Notes` — anything else the spec must record.

Do not include specific file paths or code snippets that age quickly; exception:
a prototype snippet that encodes a decision more precisely than prose (state
machine, reducer, schema, type shape), trimmed to the decision-rich parts and
marked as from a prototype. The spec records decisions already made; it never
invents one. One Spec page per effort; it has no branch and stays open until the
work ships or is abandoned.

### Work ticket (`to-tickets`)

`Task type: Task | Bug | Feature | Improvement | ...` per the project. The
`Description` is one or two sentences: what this ticket delivers. The body
carries, in order:

- `## Parent` — optional: the source spec page title and `<PREFIX>-<n>`, omitted
  when there is no spec page.
- `## What to build` — the end-to-end behaviour this ticket makes work, from the
  user's perspective, not a layer-by-layer implementation list.
- `## Acceptance criteria` — one checkbox per observable condition. Mandatory.
  Each criterion must fail at the base commit (name the observation that would
  show it false); Build ticks it only where its proof exists.
- `## Blocked by` — the blocking work tickets by `<PREFIX>-<n>` and title, or
  `None (can start immediately)`; omit when the tracker records native blocking
  edges.
- `## Close` — at merge: PR link, squash SHA, date, branch deleted, follow-ups.

Keep a work ticket under ~20 blocks / 4 KB. Never add `Phase N —`,
`Decision record —`, `Fix record`, `Execution log`, `Planning log`, or a copy of
the PR prose. Titles are plain: no `type(scope):`; the commit and PR carry the
type.

### Map page and decision tickets (`wayfinder`)

A **map** is one page carrying `Task type: Map`; it is an index, not a store.
Its body carries `## Destination`, `## Notes`, `## Decisions so far`,
`## Not yet specified`, and `## Out of scope`. A decision lives in one place —
its child ticket — and the map only gists and links it.

A **decision ticket** is a child page of the map, sized to one session. Its body
starts with `Type: research | prototype | grilling | task`, then `## Question`.
Decision tickets carry no triage role; set them to `planned` while open and
`done` on resolution. They are decisions, not implementation work, and their
claim is the `Assignee` property.

- **Blocking:** native dependency edges where the tracker has them; otherwise a
  `Blocked by: <PREFIX>-<n>, <PREFIX>-<n>` line near the top of the ticket. A
  ticket is unblocked when every listed blocker is `done`.
- **Frontier query:** the open child tickets of the map with no open blocker and
  no assignee, in map order; first wins.
- **Claim:** set `Assignee` before any work.
- **Resolve:** post the answer as a comment on the ticket, set it to `done`,
  then update the map's `## Decisions so far` by reading the map and replacing
  its full body (`replaceBody`). Graduate fog into fresh tickets; close anything
  past the destination and note it under `## Out of scope`.
- **Finish:** a cleared map is not a build plan. `to-spec` collapses it into one
  Spec page, then `to-tickets` slices that spec into work tickets.

## Lifecycle

1. **Plan.** `grill-with-docs` interviews, writes `GLOSSARY.md` and
   `docs/adr/` locally, and approves the plan; no tracker page or branch. A
   multi-session effort may instead run `wayfinder`, which publishes the map and
   its decision tickets.
2. **Spec.** `to-spec` (after its seams + draft gate) publishes one Spec page at
   `planned` with the approved draft verbatim. Skip it when the work fits one
   session and needs no spec page.
3. **Tickets.** `to-tickets` first resolves any prompt-supplied page id, URL, or
   ticket reference as the current candidate using read-only `read`/`find`
   (an unresolved reference stops the run with the failed lookup and no write),
   then asks its mandatory existing-versus-new target confirmation for every
   slice. After both that confirmation and its breakdown quiz, it publishes the
   approved vertical-slice work tickets at `planned`, blockers first, with the
   parent spec page when there is one. Reuse approved existing pages without
   `create`; create one page per approved new slice; leave any prompt-supplied
   page untouched unless the confirmation states a relationship. Search first;
   never open a second page for the same slice.
4. **Build.** Pick the first frontier work ticket (no open blocker, no
   assignee). Cut `<type>/<PREFIX>-<n>` from `origin/<BASE_BRANCH>`, read the
   ticket and its parent Spec page through the adapter, move the ticket to
   `in-progress` when coding starts, and tick each acceptance criterion as its
   proof lands.
5. **Review.** Move the ticket to `review` while the change is open; Verify
   reads the ticket, the parent spec, the acceptance criteria, and the linked
   ADRs.
6. **Done.** Apply the done gate; otherwise keep `review` with a comment naming
   the open criterion. Close the Spec page when its work is complete or
   abandoned.

Never hard-delete: archive. Never open a second tracker page for the same work.

## Done gate

`done` requires every acceptance criterion ticked and `## Close` naming the
merged PR. Tick where the proof passes, not in a batch; a review fix appends to
the same ticket's criteria and blocks `done` until it is proven. An unchecked
criterion on a `done` ticket is a defect: move it back to `review` with a
comment. `done` follows a user-approved merge; the tracker never authorizes a
merge.

## Recovery

- **Supplied reference first.** Resolve a prompt-supplied page id, URL, or ticket
  reference with `read`/`find` before any write; an unresolved reference stops
  the run with the failed lookup and never creates a replacement page.
- Branch gone: find the work ticket by title and id before creating one.
- Page archived: restore it (`in_trash: false`) instead of creating a second
  page.
- Page wrong: edit the body with `replaceBody` (read the full page first) and
  comment why; never open a second page.
- Wayfinder map stale: update the map and affected tickets, comment on any
  closed decision that changed; never silently rewrite a closed decision.

## Publishing from a skill

When a skill says "publish to the tracker", call `create` through the adapter
and report the new `<PREFIX>-<n>`. When it says "fetch the page", call `read`
and its body. Findings and generated documents go to the ticket, spec page, or
pull request, never into the repository.
