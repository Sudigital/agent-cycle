# Agent skills

Reference for `CLAUDE.md`. The contract wins where this file and the contract
disagree.

`skills/` holds twenty-five portable skills. `provenance.json` classifies each as
`repo-owned`, `adapted`, or `vendored`; `UPSTREAM.md` records the source pin for
the adapted and vendored ones.

| Skill                           | Stage                         | Context                  | Written by                                                                  |
| ------------------------------- | ----------------------------- | ------------------------ | --------------------------------------------------------------------------- |
| `grill-with-docs`               | Plan — interview + local docs | one session              | user (`/skill:grill-with-docs`)                                             |
| `grilling`                      | Plan                          | same session             | agent, called from `grill-with-docs`                                        |
| `domain-modeling`               | Plan — paper trail            | same session             | agent, called from `grill-with-docs`                                        |
| `to-spec`                       | Task — local spec             | one session              | user (`/skill:to-spec`)                                                     |
| `to-tickets`                    | Task — vertical slices        | one session              | user (`/skill:to-tickets`); the only tracker writer                         |
| `notion-cli`                    | Task — adapter                | same session             | loaded by `to-tickets`; one worked tracker adapter                          |
| `tdd`                           | Build                         | current or fresh         | agent reads `skill://tdd`                                                   |
| `code-review-and-quality`       | Verify                        | current or fresh         | agent reads `skill://code-review-and-quality`                               |
| `handoff`                       | Reset + state turns           | current or fresh         | user (`/skill:handoff`) or the agent's state-change write                   |
| `wayfinder`                     | On demand — multi-session map | one session per decision | user (`/skill:wayfinder`); installed with `--core --skill wayfinder`        |
| `diagnosing-bugs`               | On demand — debugging         | current session          | user or agent reads it                                                      |
| `improve-codebase-architecture` | On demand — audits            | current session          | user (`/skill:improve-codebase-architecture`)                               |
| `codebase-design`               | On demand — vocabulary        | current session          | agent reads `skill://codebase-design`                                       |
| `security-audit`                | On demand — security          | current session          | agent reads `skill://security-audit` (guidance); user requests a full audit |
| `pentest`                       | On demand — dynamic test      | current session          | user, on an authorized local or staging target                              |
| `frontend-design`               | On demand — shared design     | current session          | agent, only when a frontend workspace changes; in either `--platform` base  |
| `frontend-design-web`           | On demand — fullstack web     | current session          | in the `--platform fullstack` base                                          |
| `frontend-design-mobile`        | On demand — mobile app        | current session          | in the `--platform mobile` base                                             |
| `shadcn`                        | On demand — fullstack web     | current session          | `--platform fullstack --skill shadcn`                                       |
| `ui-sdk`                        | On demand — fullstack web     | current session          | `--platform fullstack --skill ui-sdk`                                       |
| `building-native-ui`            | On demand — mobile app        | current session          | `--platform mobile --skill building-native-ui`                              |
| `tamagui`                       | On demand — mobile app        | current session          | `--platform mobile --skill tamagui`                                         |
| `material-design-3-ui`          | On demand — mobile app        | current session          | `--platform mobile --skill material-design-3-ui`                            |
| `product-brainstorming`         | Before Plan — optional        | current session          | user (`/skill:product-brainstorming`)                                       |
| `llm-wiki`                      | Before Plan — optional        | current session          | user (`/skill:llm-wiki ingest`, `query`, or `lint`)                         |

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
- **Single source of truth:** `docs/agents/tracker.md` owns tracker operations,
  the work-ticket body template, and lifecycle; `docs/agents/planning.md` owns
  the local planning docs (`MAP.md`, numbered decision files, `spec.md`);
  adapters own transport mapping; skills point there instead of duplicating
  templates. Keep `SKILL.md` lean and move deep detail into references loaded on
  demand.
- **Fast path:** a direct fix, tweak, update, or refactor request goes straight
  to the named files, the edit, the touching checks, and the report — no
  interview, spec, ticket, branch, or PR unless the user asks. Load only the
  skills the touched surface needs.
- **No re-reading, no stalled foreground commands:** run finite commands yourself
  and wait for them; never re-read a passing diff or re-run a green check. The
  gate script reuses a passed stamp while HEAD, worktree digest, and steps
  match; cite its `reusing passed` line instead of reading the stamp or log.

**Foreground work.** In the cycle, the todo list is the work queue: mark the
active item `in_progress` before starting and `done` when its proof passes, and
keep it matching reality. Run every non-interactive command (tests, builds,
installs, gates, `ntn` calls) yourself in the foreground and wait for it; hold
the todo and do not end the turn on a command that has already finished. Never
spawn watchers, `&`, `nohup`, `setsid`, background jobs, managed daemons, poll
loops, or agents to watch, wait, or continue after the reply. Only a dev server,
watch mode, interactive prompt, or external CI wait is skipped and handed to the
user in the footer. Gate steps time out instead of hanging (`docs/agents/review.md`).

**Footer command — hand off to the user, not the handoff file.** Every reply
ends with the user-facing footer `**You run:** <exact command>` or
`**You run:** none — <next step or what blocks>.` It is for a command the user
must run (server, watch mode, interactive prompt, CI wait), never for a finite
check the agent can run itself. The `skill://handoff` file is session state,
separate from this footer.

**Every turn is resumable.** The handoff is current before a reply that changes
state: a state-changing turn rewrites it as the compact 12-line turn handoff
(`$TMPDIR/<repo>-handoff.md` before the ticket branch,
`$TMPDIR/<ticket>-handoff.md` after, and the repo file is deleted on the first
ticket write), keyed per ticket so parallel worktrees never share one; a pure
question or read leaves it as-is. Every stage boundary writes the full 40-line
format. The next session compares the handoff's `HEAD` with `git rev-parse
HEAD`; `skill://handoff` owns both formats and the stale-diff rule. A delegated
agent never writes either file: its final message ends with a `## Handoff` block
the parent folds in. Build, Verify, and Reset continue in the current session
unless the user starts a fresh one from the handoff.

**The tracker is a skill, not a script.** `docs/agents/tracker.md` is the
interface; an adapter skill is the only transport. `grill-with-docs` writes only
local docs (`GLOSSARY.md`, `docs/adr/`); `wayfinder` writes local
`docs/planning/<effort-slug>/MAP.md` and numbered decision files; `to-spec`
writes the local `docs/planning/<effort-slug>/spec.md`; only `to-tickets` writes
to the tracker: it resolves any prompt task id, URL, or ticket reference as the
current candidate, asks its existing-versus-new target confirmation for every
slice, and publishes the vertical-slice work tickets with blocking edges. Every
board call goes through the adapter. The worked Notion adapter is
`adapters/notion/`, with the agent skill at `skills/notion-cli/`.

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
and warning-free build — one ordered `set -e` sequence that stops at the first
non-zero exit or warning, all at zero errors and zero warnings. A skipped or
unproven step is a failure; the agent fixes the cause and reruns from the start
instead of reporting done. Claude Code loads the rule when a change touches its
`paths`; a host without path-scoped rules reads the same file for the touched
stack. Build and Verify run only the rule for the workspace the change touches.
A warning is a failure to fix, never something to silence. A Rust change also
loads the optional `<RUST_SKILL>` before its gate when the consumer sets it.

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
  `--core --skill wayfinder`): it charts a map of decision files under
  `docs/planning/<effort-slug>/`, resolves them one at a time, and joins the
  chain at `to-spec`. Use `grill-with-docs` for single-session planning.
- `to-spec` writes one spec to `docs/planning/<effort-slug>/spec.md` without a
  new interview, and makes no tracker call; `to-tickets` slices a spec or
  conversation into vertical-slice work tickets with blocking edges, after its
  breakdown quiz and its mandatory existing-versus-new target confirmation for
  every slice, and is the only skill that publishes to the tracker. A prompt
  task id, URL, or ticket reference is resolved as the current target candidate,
  an unresolved reference stops the run, and no tracker write happens before the
  target answer. Neither creates a branch; Build cuts the branch for one
  frontier work ticket. Planning bodies live in `docs/agents/planning.md` and
  the work-ticket body in `docs/agents/tracker.md`, not duplicated in the
  skills.
- `domain-modeling` is model-invocable for terminology, glossary, and ADR work;
  it follows the layout in `docs/agents/domain.md`.
- `tdd` and `code-review-and-quality` are read by the agent to drive Build and
  Verify; Build reads the work ticket through the adapter and the local spec
  file named in its `## Parent`, and records their acceptance criteria and
  out-of-scope lines verbatim in the handoff; both run or reuse the touched
  stack's gate script and write the next handoff. Verify reviews from the
  handoff, fetching the ticket or reading the spec file only when needed or in
  the single adapter pass that ticks criteria and posts the Approved comment.
- `code-review-and-quality` uses a fixed four-item todo checklist with
  conditional lanes: compact by default (security/performance only when a
  governed surface is touched), full five-axis + `REVIEW-REFERENCE.md` only for
  risk-lane, over ~1000 changed lines, or disputed changes, and routes oversized
  non-mechanical or risk-lane changes to a human. It writes the **Approved** PR
  status comment with the gate stamp and every full-gate step shown as plain-text
  `[x]`, never a Markdown task-list checkbox.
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

`docs/agents/review.md` carries the gate script and stamp reuse, the human risk lane, and the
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
