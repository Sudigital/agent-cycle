---
name: notion-adapter
description: Worked tracker adapter for Notion. Implements docs/agents/tracker.md with the `ntn` CLI; schema in schema.md, status mapping in triage.md.
---

# Notion tracker adapter

Reference implementation of `docs/agents/tracker.md`, a worked example rather than a required dependency. Only `to-tickets` publishes work tickets through this adapter; wayfinder and to-spec records stay local under `docs/planning/<effort-slug>/`. Transport is `ntn`; install, auth, pagination, and payload mechanics are in `skill://notion-cli` — read that skill before the first board call. Notion properties, enums, and block mapping are in [schema.md](schema.md); status mapping in [triage.md](triage.md).

## Interface mapping

| Interface operation | Notion implementation |
| --- | --- |
| `find(query)` | Query the tasks data source with a `Task name` contains-filter, or an `ID` equals-filter for one page. |
| `read(id)` | `ntn pages get <page-id>`; the page body is the whole record. Read before any edit. |
| `create(page)` | `POST v1/pages` with properties + `Description` + `Task type` (`Task`, `Feature`, `Bug`, …); write the approved body once with `ntn pages edit <page-id> --content <markdown>`. Name the local spec file in `## Parent` and write blocking per [schema.md](schema.md). |
| `appendBody(id, markdown)` | Append blocks with `PATCH v1/blocks/<page-id>/children` (never pass a partial body to `edit`). |
| `replaceBody(id, markdown)` | `ntn pages get <page-id>`, apply the change to the full body, then `ntn pages edit <page-id> --content <full markdown>`. |
| `appendPlan(id, steps)` | Append a `to_do` block per checklist item with `PATCH v1/blocks/<page-id>/children`. |
| `tick(id, item)` | Read `GET v1/blocks/<page-id>/children?page_size=100`, match the item's `to_do` block (an acceptance criterion), PATCH it with `{"to_do":{"checked":true}}`. |
| `comment(id, markdown)` | `POST v1/comments` with `{"parent":{"page_id":...},"markdown":...}`. |
| `setStatus(id, status)` | `PATCH v1/pages/<id>` with `{"properties":{"Status":{"status":{"name":...}}}}` using [triage.md](triage.md). |
| `archive(id)` | `PATCH v1/pages/<id>` with `{"in_trash":true}`. Never hard-delete. |
| `claim(id)` | Set the `Assignee` people property. |

The ticket number is the `ID` unique-id property; the work marker is `<PREFIX>-<n>` (prefix configured in `CLAUDE.md`). Query through `v1/data_sources/<data-source-id>/query`; the legacy database path is not portable. Keep the data source id in the environment, never in a committed file.

## Non-negotiables

- One page per work ticket, only after `to-tickets`' approval gates; never a second page for the same work. Planning files (`MAP.md`, decision files, `spec.md`) are never Notion pages.
- `Planning` (`planned`) at creation, `In progress` when Build starts, `Code Review` (`review`) while the PR is open, `Done` on merge or resolution. See [triage.md](triage.md).
- Every board read/write goes through `ntn`; no `curl` fallback.
- `ntn pages edit` replaces the whole page content; append with children PATCH, replace only after reading the full page, and tick acceptance criteria via their `to_do` blocks.
- `page_size` caps at 100; follow `has_more` with `start_cursor`.
