# Tracker interface

One ticket per unit of work. This page is the interface the skills code
against; an adapter supplies the transport. The worked example is
[`adapters/notion/`](../../adapters/notion/SKILL.md). The implementation is
always an agent skill, never a shell script: no `curl` fallback, no second
client.

## Configuration

The consumer sets these in `CLAUDE.md` or its environment:

| Name                    | Meaning                           | Example                                          |
| ----------------------- | --------------------------------- | ------------------------------------------------ |
| `<TICKET_PREFIX>`       | Human-readable ticket prefix      | `AC`                                             |
| `<TRACKER_DATA_SOURCE>` | Board or data-source identifier   | an environment variable name, never a literal id |
| `<BASE_BRANCH>`         | Branch task branches are cut from | `main` or `dev`                                  |

## Work marker

A ticket is `<PREFIX>-<n>`. The branch is the marker: `<type>/<PREFIX>-<n>`, cut
from `origin/<BASE_BRANCH>`. No stamp file. A resumed session reads the branch
and keys the handoff as `$TMPDIR/<ticket>-handoff.md`.

## Operations

Every adapter implements these. Names are stable; payload shapes are the
adapter's business.

| Operation    | Input                                              | Result                             |
| ------------ | -------------------------------------------------- | ---------------------------------- |
| `find`       | title fragment or ticket id                        | candidates: id, title, status, url |
| `read`       | ticket id                                          | body: plan, decisions, comments    |
| `create`     | title, type, priority, effort, points, description | the ticket                         |
| `appendBody` | ticket id, Markdown                                | section appended to the body       |
| `appendPlan` | ticket id, ordered steps                           | the `Plan` block                   |
| `tick`       | ticket id, step                                    | step complete                      |
| `comment`    | ticket id, Markdown                                | comment appended                   |
| `setStatus`  | ticket id, canonical status                        | new status                         |
| `claim`      | ticket id, assignee                                | ticket assigned                    |
| `archive`    | ticket id                                          | ticket archived, never deleted     |

`find` is the only read before the approval gate. `create`, `appendBody`,
`appendPlan`, and the first `setStatus` happen only after approval.

## Canonical statuses

The adapter maps these six roles; the stored label is its own.

| Role          | Used when                                         |
| ------------- | ------------------------------------------------- |
| `backlog`     | not started or needs triage                       |
| `planned`     | approved, specified, ready for Build              |
| `in-progress` | Build started                                     |
| `review`      | change open for review                            |
| `done`        | merged or otherwise complete                      |
| `blocked`     | waiting on a dependency, decision, or information |

Adapters may expose extra states; the cycle depends only on these six. The
worked Notion mapping is [`adapters/notion/triage.md`](../../adapters/notion/triage.md).

## Ticket body

`Description` is one or two sentences: problem and fix, never empty. The body
carries, in order:

- `## Problem` — optional evidence.
- `## Acceptance criteria` — one bullet per observable condition; mandatory on
  feature and bug tickets, `N/A` when nothing observable changes.
- `## Plan` — one checklist item per step, naming its artifact and proof.
- `## Verify` — exact command or click path.
- `## Decisions` — optional bullets for what did not earn an ADR.
- `## Close` — at merge: PR link, squash SHA, date, branch deleted, follow-ups.

Keep it under ~20 blocks / 4 KB. Never add `Phase N —`, `Decision record —`,
`Fix record`, `Execution log`, `Planning log`, or a copy of the PR prose.
Titles are plain: no `type(scope):`; the commit and PR carry the type.

## Plan block

The ticket carries the plan: one `Plan` section, then one checklist item per
step. It is the ticket's plan, not a copy of the conversation. Build ticks each
step as it lands; Verify reads the remaining ones. No `Plan` block means not
ready for Build.

## Lifecycle

1. **Approval gate.** The user approves the plan. Nothing is written before it.
2. **Create exactly one ticket.** Search first; reuse a matching open ticket.
   Set `planned`, write `Description` and the body.
3. **Branch.** Cut `<type>/<PREFIX>-<n>` from `origin/<BASE_BRANCH>`.
4. **Build.** Move to `in-progress` when coding starts.
5. **Review.** Move to `review` while the change is open.
6. **Done.** Apply the done gate; otherwise keep `review` with a comment naming
   the open step.

Never hard-delete: archive. Never open a second ticket for the same work.

## Done gate

`done` requires every plan step ticked and `## Close` naming the merged PR. Tick
where the proof passes, not in a batch; a review fix appends to the same plan. An
unchecked box on a `done` ticket is a defect: move it back to `review` with a
comment. `done` follows a user-approved merge; the tracker never authorizes a
merge.

## Recovery

- Branch gone: find the ticket by title and id before creating one.
- Page archived: restore it (`in_trash: false`).
- Plan wrong: edit the `Plan` block and comment why; never open a second ticket.

## Publishing from a skill

When a skill says "publish to the tracker", call `create` through the adapter
and report the new `<PREFIX>-<n>`. When it says "fetch the ticket", call `read`
and its plan. Findings and generated documents go to the ticket or the pull
request, never into the repository.
