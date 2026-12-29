# Agent skills

Reference for `CLAUDE.md`. The contract wins where this file and the contract
disagree.

`skills/` holds twenty-five portable skills. `provenance.json` classifies each as
`repo-owned`, `adapted`, or `vendored`; `UPSTREAM.md` records the source pin for
the adapted and vendored ones.

| Skill                           | Stage                         | Context                | Written by                                                                     |
| ------------------------------- | ----------------------------- | ---------------------- | ------------------------------------------------------------------------------ |
| `grill-with-docs`               | Plan — interview + local docs | one session            | user (`/skill:grill-with-docs`)                                                |
| `grilling`                      | Plan                          | same session           | agent, called from `grill-with-docs`                                           |
| `domain-modeling`               | Plan — paper trail            | same session           | agent, called from `grill-with-docs`                                           |
| `to-spec`                       | Task — spec page              | one session            | user (`/skill:to-spec`)                                                        |
| `to-tickets`                    | Task — vertical slices        | one session            | user (`/skill:to-tickets`)                                                     |
| `notion-cli`                    | Task + wayfinder — adapter    | same session           | loaded by `to-spec`, `to-tickets`, and `wayfinder`; one worked tracker adapter |
| `tdd`                           | Build                         | **fresh**              | agent reads `skill://tdd`                                                      |
| `code-review-and-quality`       | Verify                        | **fresh**              | agent reads `skill://code-review-and-quality`                                  |
| `handoff`                       | Reset + every turn            | same + **fresh**       | user (`/skill:handoff`) or the agent's state-change write                      |
| `wayfinder`                     | On demand — multi-session map | one session per ticket | user (`/skill:wayfinder`); installed with `--core --skill wayfinder`           |
| `diagnosing-bugs`               | On demand — debugging         | current session        | user or agent reads it                                                         |
| `improve-codebase-architecture` | On demand — audits            | current session        | user (`/skill:improve-codebase-architecture`)                                  |
| `codebase-design`               | On demand — vocabulary        | current session        | agent reads `skill://codebase-design`                                          |
| `security-audit`                | On demand — security          | current session        | agent reads `skill://security-audit` (guidance); user requests a full audit    |
| `pentest`                       | On demand — dynamic test      | current session        | user, on an authorized local or staging target                                 |
| `frontend-design`               | On demand — shared design     | current session        | agent, only when a frontend workspace changes; in either `--platform` base     |
| `frontend-design-web`           | On demand — fullstack web     | current session        | in the `--platform fullstack` base                                             |
| `frontend-design-mobile`        | On demand — mobile app        | current session        | in the `--platform mobile` base                                                |
| `shadcn`                        | On demand — fullstack web     | current session        | `--platform fullstack --skill shadcn`                                          |
| `ui-sdk`                        | On demand — fullstack web     | current session        | `--platform fullstack --skill ui-sdk`                                          |
| `building-native-ui`            | On demand — mobile app        | current session        | `--platform mobile --skill building-native-ui`                                 |
| `tamagui`                       | On demand — mobile app        | current session        | `--platform mobile --skill tamagui`                                            |
| `material-design-3-ui`          | On demand — mobile app        | current session        | `--platform mobile --skill material-design-3-ui`                               |
| `product-brainstorming`         | Before Plan — optional        | current session        | user (`/skill:product-brainstorming`)                                          |
| `llm-wiki`                      | Before Plan — optional        | current session        | user (`/skill:llm-wiki ingest`, `query`, or `lint`)                            |

The first nine rows of the table are the installer's default core profile; the
shared cycle skills. On-demand rows install by name (`--skill <name>`), with
`--all`, or added to core/platform via `--core --skill` or
`--platform fullstack|mobile --skill`, and cost no context until installed.
Platform bases add the shared `frontend-design` plus only that platform's
separated design rules. UI layers stay on demand because a project picks one
(`shadcn` or `ui-sdk`; `building-native-ui`/`tamagui`/`material-design-3-ui`).
The core profile never carries platform or UI-layer skills.

**Loading and token budget.** Two on-demand layers keep context small.

- **Install-time:** the core profile is nine skills; every other skill is absent
  until selected, so its description costs nothing.
- **Runtime (progressive disclosure):** an installed skill exposes only its
  frontmatter name and description until invoked; its `SKILL.md` loads on
  invocation; deep reference files (`references/`, `REVIEW-REFERENCE.md`,
  `REFERENCE.md`, UI-library guides) load only when the skill names them.
- **Single source of truth:** `docs/agents/tracker.md` owns operations,
  artifact body templates, and lifecycle; adapters own transport mapping; skills
  point there instead of duplicating templates. Keep `SKILL.md` lean and move
  deep detail into references loaded on demand.

**Todos are the user-visible progress and work is foreground-only.** The todo
list is the only work queue: every unit of work is an item before it starts and
no work happens outside it. Mark the active item `in_progress` before starting
and `done` the moment its proof passes — never in a batch at the end. Print the
list at session start and after every status change; before every reply it must
match reality, with no stale `in_progress` item while anything still runs. Run
every step in the foreground in this session: no background commands (`&`,
`nohup`, `setsid`, managed daemons), no poll loops, no agents spawned to watch,
wait, or continue after the reply. Only read-only delegation whose result the
active todo consumes immediately is allowed, and it is waited on within that
step. One active todo at a time; if blocked or waiting on the user, name the
active item and the blocker. **Agent-run commands are short finite only:**
non-interactive, expected to finish in a few seconds (short timeout, at most
10 s); long builds, installs, full suites, watch/server/CI/external waits, and
interactive commands are never started and go to the footer for the user.
Skills reinforce this in their start/finish sections; `skill://handoff` does not
rewrite until the visible list is current.

**Footer command — hand off to the user, not the handoff file.** Every reply
ends with the user-facing footer `**You run:** <exact command>` or
`**You run:** none — <next step or what blocks>.` Anything long-running,
interactive, a server/watcher, waiting on CI/external/user input, or outliving
the reply is never started by the agent (foreground or background): update the
todo with what waits, end the turn, and put the exact command in the footer for
the user to run. Only short finite commands are agent-run; everything else is a
footer handoff. The `skill://handoff` file is session state, separate from this
footer.

**Every turn is resumable.** Plan and Task run in one session; Build, Verify,
and Reset each start fresh. The handoff is current before every reply: a
state-changing turn rewrites it as the compact 12-line turn handoff
(`$TMPDIR/<repo>-handoff.md` before the ticket branch,
`$TMPDIR/<ticket>-handoff.md` after, and the repo file is deleted on the first
ticket write), keyed per ticket so parallel worktrees never share one; a pure
question leaves it as-is. Every stage boundary writes the
full 40-line format. The next session compares the handoff's `HEAD` with
`git rev-parse HEAD`; `skill://handoff` owns both formats and the stale-diff
rule. A delegated agent never writes either file: its final message ends with a
`## Handoff` block the parent folds in. Every reply says the handoff is current,
so the user can continue here or start a fresh session; a boundary that waits on
the user proposes the fresh session, or says the host cannot start one.

**The tracker is a skill, not a script.** `docs/agents/tracker.md` is the
interface; an adapter skill is the only transport. `grill-with-docs` writes only
local docs (`GLOSSARY.md`, `docs/adr/`); `to-spec` publishes the Spec page,
`to-tickets` resolves any prompt task id, URL, or ticket reference as the current
candidate, asks its existing-versus-new target confirmation for every slice, and
publishes the vertical-slice work tickets with blocking edges; `wayfinder`
publishes the map and decision tickets. Every board call goes through the
adapter. The worked Notion adapter is `adapters/notion/`, with the agent skill
at `skills/notion-cli/`.

**Frontend skills are separated by platform.** `frontend-design` is the shared
design skill; `frontend-design-web` adds browser rules, `frontend-design-mobile`
adds native mobile rules. Install the base with `--platform fullstack`
(`frontend-design`, `frontend-design-web`) or `--platform mobile`
(`frontend-design`, `frontend-design-mobile`). Add the UI layer with `--skill`:
`shadcn` or `ui-sdk` on web; `building-native-ui`, `tamagui`, or
`material-design-3-ui` on mobile. Load them only when the task changes a
frontend or mobile surface, never for backend-only or docs work; never load the
web UI layers into a native app.

**A new interface picks one UI layer.** `shadcn` covers a project with a
`components.json`, whose components arrive from the registry as styled source.
`ui-sdk` covers a project with `@ui-sdk/*` installed, whose components are
behaviors — keyboard, focus, selection, dismissal, popups, drag and drop, and
the ARIA they need — rendered in React, Vue, Svelte, Solid, web components or
Angular and styled by the app. Both are on demand; install one with
`--platform fullstack --skill shadcn` or `--platform fullstack --skill ui-sdk` (or
without the platform base using `--skill frontend-design,shadcn`).
`docs/agents/ui.md` is the full comparison, the mobile layer choice
(`building-native-ui`, `tamagui`, `material-design-3-ui`), the declaration rules
for a project that has neither installed, and how to switch.

**Stack gates are scoped too.** `<STACKS>` in `CLAUDE.md` names the stacks the
repo builds, and **Gates** installs one rule per stack at
`.claude/rules/<stack>.md`: narrow test, typecheck, lint, format, format check,
and warning-free build, all at zero errors and zero warnings. Claude Code loads
the rule when a change touches its `paths`; a host without path-scoped rules
reads the same file for the touched stack. Build and Verify run only the rule
for the workspace the change touches. A warning is a failure to fix, never
something to silence. A Rust change also loads the optional `<RUST_SKILL>`
before its gate when the consumer sets it.

## Invocation

- `grill-with-docs`, `to-spec`, `to-tickets`, `wayfinder`, `handoff`,
  `improve-codebase-architecture`, `product-brainstorming`, and `llm-wiki` are
  `disable-model-invocation`: the user types them.
- `product-brainstorming` and `llm-wiki` are optional pre-coding steps: ideation
  and a persistent `docs/wiki/`. Neither is a stage and neither replaces the
  Plan interview.
- `grill-with-docs` reads `skill://grilling` and runs the interview, then reads
  `skill://domain-modeling` to write `GLOSSARY.md` and `docs/adr/` locally. It
  creates no tracker page and cuts no branch; the settled plan feeds `to-spec`
  and `to-tickets`.
- `wayfinder` is the on-demand multi-session Plan on-ramp (install with
  `--core --skill wayfinder`): it charts a map of decision tickets on the
  tracker, resolves them one at a time, and joins the chain at `to-spec`. Use
  `grill-with-docs` for single-session planning.
- `to-spec` publishes one Spec page into the tracker without a new interview;
  `to-tickets` slices a spec or conversation into vertical-slice work tickets
  with blocking edges, after its breakdown quiz and its mandatory
  existing-versus-new target confirmation for every slice. A prompt task id,
  URL, or ticket reference is resolved as the current target candidate, an
  unresolved reference stops the run, and no tracker write happens before the
  target answer. Neither creates a branch; Build cuts the branch for one
  frontier work ticket. Their body templates live in `docs/agents/tracker.md`,
  not duplicated in the skills.
- `domain-modeling` is model-invocable for terminology, glossary, and ADR work;
  it follows the layout in `docs/agents/domain.md`.
- `tdd` and `code-review-and-quality` are read by the agent to drive Build and
  Verify; each runs the touched stack's gate and states its start (read the
  handoff, read the work ticket and its parent Spec page through the adapter,
  check `HEAD`) and finish (overwrite it for the next phase).
- `handoff` is the canonical writer: ticket path and repo fallback, compact
  12-line turn format, full 40-line stage format, `HEAD` guard, subagent block,
  and the rule never to commit it.
- `diagnosing-bugs` runs on demand for hard bugs; it requires a failing
  reproduction command before any code edit.
- `improve-codebase-architecture` reads `skill://codebase-design` and
  `skill://grilling`; scope each audit to one workspace and suppress the HTML
  report unless the user asks for it.
- `security-audit` is model-invocable for security questions and focused
  reviews; full audit mode runs only on an explicit audit or pen-test request
  and writes artifacts outside the repo.
- `pentest` runs the Strix CLI headless against an authorized local or staging
  target only; it never replaces `security-audit`'s source-first review.
- Interviews are always interactive: one form per round, one field per
  question, recommendation pre-selected, plus one optional **Ask me anything**
  field so the user can ask before submitting.

## Review policy

`docs/agents/review.md` carries the CI gate, the human risk lane, and the
generated-artefact rules that `code-review-and-quality` reads.

## Editing

Change the skill's `SKILL.md` in place on the ticket that needs the change.
There is no override layer and no re-vendor step: a repo rule lives next to the
text it corrects, and `CLAUDE.md` holds the cross-cutting contract. `skills/` is
excluded from the formatter so a pass never rewraps the prose.

## Layout

One level only: `skills/<name>/SKILL.md`. Companion files (`mocking.md`,
`tests.md`, `rules/`) sit inside the same skill directory. A skill nested deeper
is invisible to the installer and to most hosts.
