# Notion schema

Notion properties, enums, and block mapping for the tasks data source. The interface — operations, work-ticket body template, and lifecycle — is `docs/agents/tracker.md`; transport mechanics (install, auth, query) are `skill://notion-cli`. Only `skill://to-tickets` writes work tickets here; wayfinder maps/decisions and to-spec specs stay local under `docs/planning/<effort-slug>/` (`docs/agents/planning.md`). The lifecycle in `CLAUDE.md` wins where they disagree.

## Enums

**Status:** Not started | Planning | In progress | On Hold | Delayed | Code Review | Quality Assurance | Done | Archived

**Task type (multi_select):** Task | Bug | Feature | Improvement | Polish | Performance | Refactor | Frontend | Backend | Infrastructure | Docs

**Priority:** Critical | High | Medium | Low | Neutral

**Effort level:** Small | Medium | Large

`Points` is mandatory on the reference board; a consumer may drop it but must update this schema and its form defaults. `Description` is mandatory: one or two sentences naming the problem and the fix. Only work tickets live on the board; planning files in `docs/planning/<effort-slug>/` keep no Notion page and no `<PREFIX>-<n>` id.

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

- **Work ticket**: `Description` property + body sections `## Parent` (optional: the local `docs/planning/<effort-slug>/spec.md` title and path), `## What to build`, `## Acceptance criteria` (one `- [ ]` per criterion → Notion `to_do` blocks), `## Blocked by` (or `None (can start immediately)`; omit with native edges), and `## Close` at merge. Build ticks each `to_do` as its proof lands; Verify reads the rest.
- A `Docs` page is documentation, not work: `Status: Done`, no branch.
- Wayfinder maps/decisions and `to-spec` specs are **not** Notion pages: they live in `docs/planning/<effort-slug>/` (`docs/agents/planning.md`). Only work tickets are created on the board.

## Archive

PATCH `{"in_trash": true}`; `archived` is the legacy field and new writes use `in_trash`. Never hard-delete a page.

## Work-ticket operations

Used by `skill://to-tickets`; general rules are in `docs/agents/tracker.md` **Operations** and **Lifecycle**.

- **Blocking**: Notion has no native dependency edge; write `Blocked by: <PREFIX>-<n>, <PREFIX>-<n>` near the top of the body. A ticket is unblocked when every listed blocker is `Done`.
- **Frontier query**: among the effort's open work tickets with a work-ticket body, drop any with an `Assignee` or an open `Blocked by`; first in spec or map order wins.
- **Claim**: set `Assignee` before any work.
- **Plan files**: `MAP.md`, decision files, and `spec.md` are local under `docs/planning/<effort-slug>/`; never create Notion pages for them.
