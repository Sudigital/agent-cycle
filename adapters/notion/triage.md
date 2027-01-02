# Triage mapping

Two vocabularies live here. The six **canonical lifecycle statuses** in
`docs/agents/tracker.md` drive Task, Build, Verify, and Close. The six
**triage roles** below classify an incoming issue. Notion has no label field, so
the adapter records both as a `Status` value (plus `Priority` where a role needs
disambiguating).

## Canonical lifecycle statuses

| Role | Notion value | Used when |
| --- | --- | --- |
| `backlog` | `Status: Not started` | Not started or needs triage |
| `planned` | `Status: Planning` | Approved, specified, ready for Build |
| `in-progress` | `Status: In progress` | Build started |
| `review` | `Status: Code Review` | Change open for review |
| `done` | `Status: Done` | Merged or otherwise complete |
| `blocked` | `Status: Delayed` | Waiting on a dependency, decision, or information |

`On Hold` and `Quality Assurance` serve the triage roles below; do not use them
for the six lifecycle moves.

| Role | Notion value | Meaning |
| --- | --- | --- |
| `needs-triage` | `Status: Not started` | Maintainer needs to evaluate this issue |
| `needs-info` | `Status: On Hold` | Waiting on the reporter for more information |
| `ready-for-agent` | `Status: Planning` | Fully specified, ready for an autonomous agent |
| `ready-for-human` | `Status: Quality Assurance` | Requires human implementation or check |
| `block` | `Status: Delayed` | Waiting on another task or a decision |
| `wontfix` | `Status: Archived` | Will not be actioned |

The canonical `planned` status and the triage role `ready-for-agent` both use
`Planning`; a work ticket created by `to-tickets` is `planned` and
agent-grabbable by construction, so do not run triage over it. The canonical
`blocked` status and triage role `block` both use `Delayed`. Wayfinder decision
files and to-spec specs are local `docs/planning/<effort-slug>/` files, not
board items, so they never carry a Notion status.

When a skill mentions a role — "apply the AFK-ready triage label" — set the
corresponding tracked value from this table through `skill://notion-cli`.

`to-tickets` creates each work ticket at `Status: Planning` after its approval
gates, and Build moves it to `In progress` (see `CLAUDE.md` → **The 5-stage
cycle**). `Priority` distinguishes the agent-ready and human-ready variants.
