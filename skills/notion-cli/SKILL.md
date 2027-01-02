---
name: notion-cli
description: >-
  Use the Notion CLI (`ntn`) as the worked tracker adapter: call the Notion
  API, manage workers, upload files, create pages, and query a data source. Use
  when the user asks to "call the Notion API", "deploy a worker", "upload a
  file to Notion", "create a page", "query a database", or any task involving
  the `ntn` command. The tracker interface is `docs/agents/tracker.md`; this
  adapter's schema is `adapters/notion/schema.md` and its status mapping is
  `adapters/notion/triage.md`.
---

# Notion CLI adapter

The self-documenting `ntn` CLI is this adapter's only transport. The interface — operations, lifecycle, and the work-ticket body — is `docs/agents/tracker.md`; `adapters/notion/SKILL.md` maps it to Notion. Only `to-tickets` writes work tickets through this adapter; wayfinder and to-spec keep their records in local `docs/planning/<effort-slug>/` files. This file supplies the CLI mechanics, never the contract.

## Install and authenticate

```bash
command -v ntn || curl -fsSL https://ntn.dev | bash
```

The install script runs remote code; if network installs are not approved, stop and report. Never hand-roll `curl` API calls.

The consumer owns credentials. A common `.env` holds `NOTION_API_KEY`; `ntn` reads `NOTION_API_TOKEN`. Read keys by name — never source `.env`:

```bash
nvar() { awk -F= -v k="$1" '$1==k { sub(/^[^=]*=/, ""); print; exit }' .env; }
export NOTION_API_TOKEN="$(nvar NOTION_API_KEY)"
export NOTION_TASKS_DATA_SOURCE="$(nvar NOTION_TASKS_DATA_SOURCE)"
```

Check `NOTION_API_TOKEN` first; use `ntn login` / `ntn logout` only when no token exists (`login` requires the user to visit a URL).

## Look up and read

- `ntn api ls` — public endpoints; `ntn api <path> --help|--docs|--spec` — methods, docs, OpenAPI fragment.
- `ntn pages get <page-id>` — read a page body as Markdown; the page is the whole record.
- `<command> --help` — help for any command.
- Tracker work does not need generic API shapes, uploads, or workers; those live in [REFERENCE.md](REFERENCE.md), loaded only for that task.

## Wire pages

Query the tasks data source via `v1/data_sources/<id>/query` (never the legacy `v1/databases/<id>/query`, which returns `400` on some workspaces):

```bash
# by ticket number — the value is a bare number, never an object
ntn api "v1/data_sources/$NOTION_TASKS_DATA_SOURCE/query" -X POST \
  -d '{"filter":{"property":"ID","unique_id":{"equals":123}}}' \
  | jq -c 'if .object=="error" then {error:.message} else .results[] | {id, status:.properties.Status.status.name} end'

# create a page with its properties (schema/forms in adapters/notion/schema.md)
PAGE_ID=$(ntn api v1/pages -d "{
  \"parent\": {\"data_source_id\": \"$NOTION_TASKS_DATA_SOURCE\"},
  \"properties\": {
    \"Task name\": {\"title\": [{\"text\": {\"content\": \"Fix login\"}}]},
    \"Task type\": {\"multi_select\": [{\"name\": \"Bug\"}]},
    \"Status\": {\"status\": {\"name\": \"Planning\"}},
    \"Priority\": {\"select\": {\"name\": \"High\"}},
    \"Effort level\": {\"select\": {\"name\": \"Medium\"}},
    \"Points\": {\"number\": 2},
    \"Description\": {\"rich_text\": [{\"text\": {\"content\": \"Remember me expires early.\"}}]}
  }
}" | jq -r '.id')

# write the approved body once; pages edit REPLACES page content
ntn pages edit "$PAGE_ID" --content '## What to build
...
## Acceptance criteria
- [ ] ...
## Blocked by
- None (can start immediately)'
```

Call `ntn pages get <page-id>` before any edit or comment; never rebuild a body from memory. To append a section, `PATCH v1/blocks/<page-id>/children`; to replace, read the full page, apply the change, and `ntn pages edit` the full body.

```bash
# comment with Markdown
ntn api v1/comments -d '{"parent":{"page_id":"abc123"},"markdown":"Here is a [link](https://example.com)."}'

# append blocks (append, never replace)
ntn api "v1/blocks/PAGE_ID/children" -X PATCH -d '{
  "children": [
    {"object":"block","type":"heading_2","heading_2":{"rich_text":[{"type":"text","text":{"content":"Close"}}]}},
    {"object":"block","type":"paragraph","paragraph":{"rich_text":[{"type":"text","text":{"content":"Merged in #12."}}]}}
  ]
}'

# tick an acceptance criterion: find its to_do block, then patch it
ntn api "v1/blocks/PAGE_ID/children?page_size=100" \
  | jq -r '.results[] | select(.type=="to_do" and (.to_do.rich_text[0].plain_text | test("Refresh the"))) | .id'
ntn api "v1/blocks/BLOCK_ID" -X PATCH -d '{"to_do":{"checked":true}}'
```

`markdown` supports inline formatting (bold, italic, code, links); fall back to `rich_text` only for mentions, custom emoji, or colors.

## Rules

- `ntn pages edit` replaces the whole content; never pass a partial body. Append with `PATCH v1/blocks/<page-id>/children`; tick acceptance criteria through their `to_do` blocks.
- Archive pages with `{"in_trash": true}`; never hard-delete a page.
- `page_size` caps at 100; when `.has_more` is true, re-query with `{"start_cursor":"<next_cursor>"}`.
- Keep each `ntn` call non-interactive and wait for it; never background it or chain one into a poll loop.
- One page per work ticket, created only after `to-tickets`' approval gates; never commit tracker content or findings into the repo (planning docs under `docs/planning/<effort-slug>/` are the local exception).
- Never fall back to hand-written `curl` in the loop. If `ntn` cannot run, stop and report.
