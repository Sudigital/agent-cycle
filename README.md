# agent-cycle

[![CI](https://github.com/Sudigital/agent-cycle/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Sudigital/agent-cycle/actions/workflows/ci.yml)
[![Release](https://github.com/Sudigital/agent-cycle/actions/workflows/release.yml/badge.svg)](https://github.com/Sudigital/agent-cycle/actions/workflows/release.yml)

A portable agent skill kit for token-minimal, auditable agent work: a five-stage
cycle (interview → approval → spec/tickets → TDD → review → handoff), twenty-five
curated skills drawn from multiple authors, and a copy-in installer that
verifies every file by SHA-256.

The kit is prose, not a framework. It ships a workflow-only contract, a tracker
interface with a worked Notion adapter, and an installer that records exactly
what it copied. There are no runtime dependencies, the installer creates no
symlinks, and it makes no network access at install time. It requires Node 20 or
newer.

Two properties keep the token cost low and the copy auditable:

- **Curation over collection.** Each skill covers one stage or one on-demand
  discipline. Skills are installed **on demand** (the core profile is nine
  skills; everything else installs only when selected), and each skill uses
  **progressive disclosure**: only its name and description are visible until
  invoked, its `SKILL.md` loads on demand, and deep reference files load only
  when it points to them.
- **Deterministic copies.** `provenance.json`, `UPSTREAM.md`, and the lockfile
  record source, commit, license, and SHA-256 per file; `--check` recomputes
  them.

## Quick start

A fresh project installs the skills and the contract they reference:

```bash
npx github:Sudigital/agent-cycle#v0.15.2 install --target . --both --with-docs
```

That writes `.omp/skills/` and `.claude/skills/`, copies `CLAUDE.md`,
`docs/agents/`, and `adapters/` into the project root, and installs each stack
gate as `.claude/rules/<stack>.md`. It refuses to overwrite an existing
contract file, including a gate rule; merge those manually.

The default install is the **core profile**: `grill-with-docs`, `grilling`,
`domain-modeling`, `to-spec`, `to-tickets`, `notion-cli`, `tdd`,
`code-review-and-quality`, and `handoff`. Those nine skills are shared across
platforms. Platform base rules and optional layers install only by flag:

```bash
# core + shared frontend-design + the platform's separated design rules
npx github:Sudigital/agent-cycle#v0.15.2 install --target . --both --with-docs --platform fullstack
npx github:Sudigital/agent-cycle#v0.15.2 install --target . --both --with-docs --platform mobile

# add the project's on-demand layer (pick one per layer)
npx github:Sudigital/agent-cycle#v0.15.2 install --target . --both --with-docs --platform fullstack --skill shadcn
npx github:Sudigital/agent-cycle#v0.15.2 install --target . --both --with-docs --platform fullstack --skill ui-sdk
npx github:Sudigital/agent-cycle#v0.15.2 install --target . --both --with-docs --platform mobile --skill building-native-ui
npx github:Sudigital/agent-cycle#v0.15.2 install --target . --both --with-docs --platform mobile --skill tamagui,material-design-3-ui

# optional multi-session planning map, or any other on-demand skill, added to core
npx github:Sudigital/agent-cycle#v0.15.2 install --target . --both --with-docs --core --skill wayfinder

# every skill, or named skills only
npx github:Sudigital/agent-cycle#v0.15.2 install --target . --both --with-docs --all
npx github:Sudigital/agent-cycle#v0.15.2 install --target . --both --with-docs --skill pentest --skill shadcn
```

`--platform fullstack` adds `frontend-design` and `frontend-design-web`;
`--platform mobile` adds `frontend-design` and `frontend-design-mobile`. UI
layers stay on demand because a project picks one: `shadcn` or `ui-sdk` on
web/fullstack, and `building-native-ui`, `tamagui`, or `material-design-3-ui`
on mobile. `--skill` alone installs only the named skills; with `--core` or
`--platform` it adds them to that profile. `--platform` installs core plus the
platform base; `--all` installs everything; a plain `install` returns to core.
A different profile prunes the skill files the previous lock named. The lock
records the selection; `--check` with no profile follows it, and an explicit
profile asserts one.

Skills only, into an existing project:

```bash
npx github:Sudigital/agent-cycle#v0.15.2 install --target .omp/skills
npx github:Sudigital/agent-cycle#v0.15.2 install --target .claude/skills
```

The skills reference `docs/agents/` and `adapters/`; copy those from a checkout
or use `--with-docs` on a fresh project. The installer does not create
`AGENTS.md`; add the relative symlink if your host reads that name.

Each skills install writes `.skills-lock.json`; `--with-docs` also writes
`.agent-cycle-contract.json`. Both record the source, ref, the commit when
installed from a git checkout, and a SHA-256 per file. Verify at any time:

```bash
npx github:Sudigital/agent-cycle#v0.15.2 --check --target .omp/skills
npx github:Sudigital/agent-cycle#v0.15.2 --check --target . --both --with-docs
```

`--check` recomputes the hashes and exits non-zero when a file is missing,
changed, or the lock names a different source or tag. It refuses symlinked
targets and paths. `--strict` also fails on files the lock does not name.
Re-run `install` to repair the copy. The npx tarball has no git metadata, so its
lock records the tag and hashes without a commit.

## What is in the box

| Path                          | Purpose                                                                                                                                                     |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/`                     | The twenty-five portable skills, one directory per skill; the core profile is nine, `--platform` adds a platform base, and `--skill` adds on-demand layers. |
| `CLAUDE.md`                   | The workflow contract: fast path, five stages, approval gates, gate rules, handoffs, execution rules.                                                       |
| `AGENTS.md`                   | Relative symlink to `CLAUDE.md` for hosts that read that name.                                                                                              |
| `docs/agents/gates/`          | Per-stack check-gate templates, installed as `.claude/rules/<stack>.md`.                                                                                    |
| `docs/agents/gate-runner.mjs` | Portable gate runner: ordered steps, warning scan, log, and HEAD + worktree stamp reused once per change.                                                   |
| `docs/agents/planning.md`     | Local planning docs: `wayfinder` maps/decisions and `to-spec` specs under `docs/planning/<effort-slug>/`; never tracker pages.                              |
| `docs/agents/tracker.md`      | The tracker interface every adapter implements; only `to-tickets` writes work tickets to it.                                                                |
| `docs/agents/skills.md`       | Which stage loads which skill, and when.                                                                                                                    |
| `docs/agents/ui.md`           | Platform skill sets and UI layers: shadcn/ui-sdk for fullstack, the mobile stack, and how to declare them.                                                  |
| `docs/agents/domain.md`       | Glossary and ADR conventions the skills consume.                                                                                                            |
| `docs/agents/review.md`       | Gate script and stamp reuse, human risk lane, and generated-artefact review policy.                                                                         |
| `docs/agents/worktrees.md`    | Single versus parallel tickets: worktree layout, per-worktree state, and merge order.                                                                       |
| `docs/agents/prompt.md`       | Copy-paste prompt for running the whole cycle end to end.                                                                                                   |
| `adapters/notion/`            | Worked adapter: `ntn` mechanics, schema, and status mapping.                                                                                                |
| `provenance.json`             | One row per skill: path, classification, source, commit, license, license file.                                                                             |
| `UPSTREAM.md`                 | The upstream pins behind the adapted and vendored skills.                                                                                                   |

Every adapted or vendored skill carries its upstream license text as
`LICENSE.txt` in its skill directory.

## The cycle

1. **Plan** — `grill-with-docs` interviews until the work is unambiguous, writes
   `GLOSSARY.md` and `docs/adr/` locally, and settles the seams. Too big for one
   session: `wayfinder` charts a local map of decision files under
   `docs/planning/<effort-slug>/` and rejoins at `to-spec`.
2. **Task** — `to-spec` writes one spec to
   `docs/planning/<effort-slug>/spec.md`; `to-tickets` resolves any prompt task
   id, URL, or ticket reference as the current target, searches for existing
   matches when none is given, and confirms existing-versus-new for every slice
   after its breakdown quiz before it publishes vertical-slice work tickets with
   blocking edges. `to-tickets` is the only skill that writes to the tracker;
   Build picks a frontier ticket and branches from it.
3. **Build** — read the work ticket and its local spec file, then red, green,
   refactor, in the smallest workspace; the stage handoff carries the acceptance
   criteria and out-of-scope lines verbatim so Verify starts without tracker
   fetches.
4. **Verify** — one review pass over the diff on a fixed four-item todo
   checklist (docs/scripts/small changes use the compact lane; risk-lane or
   over ~1000 changed lines get the full five-axis lane or a human); findings
   labeled; the touched stack's gate script runs the full sequence in the
   foreground, stops at the first failure, warning, or step timeout (default
   5 minutes), and writes a stamp keyed by HEAD + worktree so Verify reuses a
   matching Build stamp by citing the `reusing passed` line instead of rerunning
   or reading the stamp. The verdict is Approve or Request changes, and the
   **Approved** PR comment shows the gate stamp and every full-gate step as
   plain-text `[x]` (never a Markdown task-list checkbox). The risk lane in
   `docs/agents/review.md` decides who must look.
5. **Reset** — a compact handoff kept current, full at stage boundaries: the
   active todo and the exact next command.

A direct request — a fix, tweak, update, or refactor — skips the cycle: the
agent reads the named files, edits, runs the touching checks itself, and
reports, with no interview, spec, ticket, or branch unless the user asks. The
five-stage cycle runs when the user asks for it or the work needs a ticket.
Build, Verify, and Reset can continue in the current context or start fresh from
the handoff; the handoff is the transport between sessions and the work ticket
and its local spec file are the approved record. A state-changing turn rewrites
the 12-line handoff; a stage boundary writes the full format. The todo list is
the work queue and progress view, kept current as each proof passes. Work is
foreground-only: the agent runs tests, builds, installs, gates, and tracker
calls itself and waits for them; never background a command or spawn an agent to
watch or wait. Gate steps time out instead of hanging. Keep tool output to
changed lines and failing tests, never dumping full diff or log. Only a dev
server, watch mode, interactive prompt, or external CI wait is skipped. Every
reply ends with a user-facing footer,
`**You run:** <exact command>` or `**You run:** none — <next step or what blocks>.`,
for commands the user must run. The footer is separate from the `handoff` skill
file (which records resumable session state).

After `--with-docs` and the configuration in `CLAUDE.md`, the pipeline is
identical whichever adapter is installed: the worked Notion adapter saves the
vertical-slice work tickets as pages in your Notion data source instead of
GitHub issues; wayfinder maps/decisions and `to-spec` specs stay in
`docs/planning/<effort-slug>/` in the repository.

A merge needs the approving verdict, green checks, and the user's explicit
approval; the agent never self-merges. Opening the pull request is a gate too:
the agent asks first, then pushes and opens it only after the answer.

## Parallel tickets

One checkout runs one ticket at a time. To keep two tickets moving, give each
one a git worktree on its own branch:

```bash
git fetch origin
git worktree add -b feat/AC-12 ../agent-cycle-wt/AC-12 origin/main
```

The five stages, the gates, and the approval gates do not change. The handoff is
already keyed per ticket, so two worktrees never share one; dependencies and the
skills install are per checkout and must be installed in the new worktree before
its first gate. Merge serially: after any merge, rebase the next branch and
re-run its gate. [`docs/agents/worktrees.md`](docs/agents/worktrees.md) covers
the commands, the single-versus-parallel trade-off, and the failure modes.

## Run it from one prompt

Copy the prompt in [`docs/agents/prompt.md`](docs/agents/prompt.md) into a fresh
agent session, fill the placeholders, and send it. It carries the work from Plan
to Reset and stops only at the plan approval, the merge approval, or a real
blocker.

## Skills

| Skill                           | Stage                                   |
| ------------------------------- | --------------------------------------- |
| `grill-with-docs`               | Plan — interview + local docs           |
| `grilling`                      | Plan                                    |
| `domain-modeling`               | Plan — paper trail                      |
| `to-spec`                       | Task — local spec file                  |
| `to-tickets`                    | Task — vertical-slice tickets (tracker) |
| `notion-cli`                    | Task (worked adapter)                   |
| `tdd`                           | Build                                   |
| `code-review-and-quality`       | Verify                                  |
| `handoff`                       | Reset                                   |
| `wayfinder`                     | On demand — multi-session decision map  |
| `diagnosing-bugs`               | On demand — debugging                   |
| `improve-codebase-architecture` | On demand — audits                      |
| `codebase-design`               | On demand — module vocabulary           |
| `security-audit`                | On demand — security review             |
| `pentest`                       | On demand — authorized dynamic testing  |
| `frontend-design`               | On demand — shared frontend design      |
| `frontend-design-web`           | On demand — fullstack web               |
| `frontend-design-mobile`        | On demand — mobile app                  |
| `shadcn`                        | On demand — fullstack web UI layer      |
| `ui-sdk`                        | On demand — fullstack web UI layer      |
| `building-native-ui`            | On demand — mobile app (Expo)           |
| `tamagui`                       | On demand — mobile app UI               |
| `material-design-3-ui`          | On demand — mobile app (Material 3)     |
| `product-brainstorming`         | Before Plan — optional ideation         |
| `llm-wiki`                      | Before Plan — optional research wiki    |

The first nine rows are the shared core profile installed by default. The
platform bases install only by flag: `--platform fullstack` adds
`frontend-design`, `frontend-design-web`; `--platform mobile` adds
`frontend-design`, `frontend-design-mobile`. `frontend-design` is shared visual
direction; the `-web` and `-mobile` skills carry the separated platform rules.
UI layers (`shadcn`, `ui-sdk`, `building-native-ui`, `tamagui`,
`material-design-3-ui`) and `wayfinder` stay on demand; add them to core or a
platform base with `--skill`. Deep reference files (design calibration and
copy rules, the review checklist, TDD examples, Notion API reference, UI library
guides) load only when the skill names them, so a skill's `SKILL.md` stays lean.

`grill-with-docs` writes decisions into local `GLOSSARY.md` and `docs/adr/`; it
publishes nothing to the tracker. `wayfinder` (for work too big for one session)
charts decision files locally under `docs/planning/<effort-slug>/` and hands off
to `to-spec`, which writes `docs/planning/<effort-slug>/spec.md`; only
`to-tickets` writes to the tracker: it resolves a prompt task id, URL, or
ticket reference as the current candidate, asks existing-versus-new for every
slice before any tracker write, and publishes the vertical-slice work tickets
with blocking edges; each work ticket gets its own branch and fresh
Build/Verify sessions.

On web/fullstack, pick one UI layer: `shadcn` when the components come from the
shadcn registry and carry its styles, `ui-sdk` when `@ui-sdk/core` supplies the
behavior and the app supplies the styles. On a mobile app, use
`building-native-ui` for Expo Router structure, `tamagui` for the component
system, and `material-design-3-ui` for Material 3 rules.
[`docs/agents/ui.md`](docs/agents/ui.md) compares the layers, records how a
project declares its choice, and covers switching.

## Adapting the contract

`CLAUDE.md` uses placeholders for the ticket prefix, tracker data source, base
branch, the stacks the repo builds, and one full check gate per stack (narrow
test, typecheck, lint, format, format check, and warning-free build), defined
once as that stack's gate script (`gate.config.json` + `gate-runner.mjs`) and
called by the agent, CI, and release. A passed gate writes a stamp keyed by HEAD
and worktree digest and steps; a matching stamp is reused instead of rerunning
(the runner prints `reusing passed`), each step times out after 5 minutes
(`timeoutMs` in `gate.config.json`), and the gate always runs in the foreground.
The `ts` block is the default; a `rust` block ships beside it with Cargo
commands that deny warnings and an optional `<RUST_SKILL>` to load before the
gate. A gate passes only at zero errors and zero warnings: a warning is a
failure to fix, never something to silence with a higher threshold. A consumer
fills in the blocks it uses and adds its product invariants in an overlay. The
kit deliberately carries no product rules: its skills stay useful in any
repository.

When the contract is installed into an existing project, the agent audits the
repo's hooks and workflows first (`core.hooksPath`, `.husky/`, `lint-staged`,
`.github/workflows/`) and asks in one form before reducing CI to a single gate
job or removing husky hooks; the gate script replaces pre-commit checks.

For a tracker other than Notion, implement the operations in
`docs/agents/tracker.md` as one adapter skill and keep the six canonical status
roles. The Notion adapter is the reference, not a dependency.

## Provenance and licensing

`provenance.json` classifies every skill as `repo-owned`, `adapted`, or
`vendored`; `UPSTREAM.md` records the upstream commit for the latter two.
`THIRD-PARTY-NOTICES.md` lists source, commit, license, and license file per
skill. Our own prose is MIT. Every adapted or vendored skill keeps its upstream
license text, including the MIT copyright and permission notices and the full
Apache-2.0 text.

## Contributing and security

Read `CONTRIBUTING.md` before changing a skill, and `SECURITY.md` before
reporting a vulnerability. This project follows the Contributor Covenant 2.1.

## AI credit

The v0.1.1 and v0.2.0 releases were authored with assistance from **omp** running
**deepseek-flash**. Commits carry an `Assisted-by: omp (deepseek-flash)`
trailer when that is true, and no other assistant is credited.

## License

MIT © 2026 Sudigital. See `LICENSE` and `THIRD-PARTY-NOTICES.md`.
