# Notion schema

Notion properties, enums, block mapping, and wayfinding details for the tasks data source. The interface — operations, artifact body templates, lifecycle, and wayfinding rules — is `docs/agents/tracker.md`; transport mechanics (install, auth, query) are `skill://notion-cli`. The lifecycle in `CLAUDE.md` wins where they disagree.

## Enums

**Status:** Not started | Planning | In progress | On Hold | Delayed | Code Review | Quality Assurance | Done | Archived

**Task type (multi_select):** Task | Bug | Feature | Improvement | Polish | Performance | Refactor | Frontend | Backend | Infrastructure | Docs | Spec | Map

**Priority:** Critical | High | Medium | Low | Neutral

**Effort level:** Small | Medium | Large

`Points` is mandatory on the reference board; a consumer may drop it but must update this schema and its form defaults. `Description` is mandatory: one or two sentences naming the problem and the fix. A `Spec` or `Map` page keeps its `<PREFIX>-<n>` id so branches and PRs resolve.

## Properties

| Property       | Type           |
| -------------- | -------------- |
| `ID`           | `unique_id`    |
| `Task name`    | `title`        |
| `Status`       | `status`       |
| `Task type`    | `multi_select` |
| `Priority`     | `select`       |
| `Points`       | `number`       |
| `Due date`     | `date`         |
| `Description`  | `rich_text`    |
| `Effort level` | `select`       |
| `Assignee`     | `people`       |

## Block mapping

Write the approved body once at creation with `ntn pages edit <page-id> --content <markdown>`; `edit` replaces content, so never pass a partial body. Later sections append with `PATCH v1/blocks/<page-id>/children`.

- **Work ticket**: `Description` property + body sections `## Parent` (optional spec title + `<PREFIX>-<n>`), `## What to build`, `## Acceptance criteria` (one `- [ ]` per criterion → Notion `to_do` blocks), `## Blocked by` (or `None (can start immediately)`; omit with native edges), and `## Close` at merge. Build ticks each `to_do` as its proof lands; Verify reads the rest.
- **Spec page** (`Task type: Spec`): `Description` property + the Spec page body sections in `docs/agents/tracker.md`, written once at creation. No branch; close `Done` when work ships or is abandoned.
- **Map page** (`Task type: Map`): `Description` property + the map sections (`Destination`, `Notes`, `Decisions so far`, `Not yet specified`, `Out of scope`) written at creation; update via read + full-body `edit`.
- A `Docs` page is documentation, not work: `Status: Done`, no branch.

## Archive

PATCH `{"in_trash": true}`; `archived` is the legacy field and new writes use `in_trash`. Never hard-delete a page.

## Wayfinding operations

Used by `skill://wayfinder`; general rules are in `docs/agents/tracker.md` **Wayfinding operations**.

- **Map**: one page with `Task type: Map`.
- **Decision ticket**: child page (`Task type: Task`) whose body starts with `Type: research | prototype | grilling | task`, then `## Question`, with `Part of: <MAP-PREFIX>-<n>` (or a parent relation). No triage role: `Status: Planning` (`planned`) while open, `Done` on resolution.
- **Blocking**: Notion has no native dependency edge; write `Blocked by: <PREFIX>-<n>, <PREFIX>-<n>` near the top of the body. A ticket is unblocked when every listed blocker is `Done`.
- **Frontier query**: among the map's open child pages with a `Type:` line, drop any with an `Assignee` or an open `Blocked by`; first in map order wins.
- **Claim**: set `Assignee` before any work.
- **Resolve**: post the answer with `POST v1/comments`, set the ticket `Status: Done`, then read the map and replace its full body with `ntn pages edit` to update `## Decisions so far` and `## Not yet specified`.
