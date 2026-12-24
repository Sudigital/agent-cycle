# agent-cycle

[![CI](https://github.com/Sudigital/agent-cycle/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Sudigital/agent-cycle/actions/workflows/ci.yml)
[![Release](https://github.com/Sudigital/agent-cycle/actions/workflows/release.yml/badge.svg)](https://github.com/Sudigital/agent-cycle/actions/workflows/release.yml)

A portable agent skill kit for token-minimal, auditable agent work: a five-stage
cycle (interview → approval → ticket → TDD → review → handoff), eighteen
curated skills drawn from multiple authors, and a copy-in installer that
verifies every file by SHA-256.

The kit is prose, not a framework. It ships a workflow-only contract, a tracker
interface with a worked Notion adapter, and an installer that records exactly
what it copied. There are no runtime dependencies, the installer creates no
symlinks, and it makes no network access at install time. It requires Node 20 or
newer.

Two properties keep the token cost low and the copy auditable:

- **Curation over collection.** Each skill covers one stage or one on-demand
  discipline, so the model reads a small, high-signal set instead of a full
  library.
- **Deterministic copies.** `provenance.json`, `UPSTREAM.md`, and the lockfile
  record source, commit, license, and SHA-256 per file; `--check` recomputes
  them. The installer's default **core** profile holds only the eight skills the
  cycle reads, so on-demand skills cost no context until you install them.

## Quick start

A fresh project installs the skills and the contract they reference:

```bash
npx github:Sudigital/agent-cycle#v0.12.1 install --target . --both --with-docs
```

That writes `.omp/skills/` and `.claude/skills/`, copies `CLAUDE.md`,
`docs/agents/`, and `adapters/` into the project root, and installs each stack
gate as `.claude/rules/<stack>.md`. It refuses to overwrite an existing
contract file, including a gate rule; merge those manually.

The default install is the **core profile**: `grill-with-docs`, `grilling`,
`domain-modeling`, `to-spec`, `notion-cli`, `tdd`, `code-review-and-quality`,
and `handoff`. Choose on-demand skills explicitly:

```bash
# every skill
npx github:Sudigital/agent-cycle#v0.12.1 install --target . --both --with-docs --all

# named skills only; the flag is repeatable and accepts a comma-separated list
npx github:Sudigital/agent-cycle#v0.12.1 install --target . --both --with-docs --skill pentest --skill shadcn
```

A selection replaces the profile rather than adding to it: `--skill pentest`
installs only `pentest`, and a plain `install` returns to core. Re-install with
every skill you want together, and note that a different profile prunes the
skill files the previous lock named. The lock records the selection; `--check`
with no profile follows it, and `--core`, `--all`, or `--skill` asserts one.

Skills only, into an existing project:

```bash
npx github:Sudigital/agent-cycle#v0.12.1 install --target .omp/skills
npx github:Sudigital/agent-cycle#v0.12.1 install --target .claude/skills
```

The skills reference `docs/agents/` and `adapters/`; copy those from a checkout
or use `--with-docs` on a fresh project. The installer does not create
`AGENTS.md`; add the relative symlink if your host reads that name.

Each skills install writes `.skills-lock.json`; `--with-docs` also writes
`.agent-cycle-contract.json`. Both record the source, ref, the commit when
installed from a git checkout, and a SHA-256 per file. Verify at any time:

```bash
npx github:Sudigital/agent-cycle#v0.12.1 --check --target .omp/skills
npx github:Sudigital/agent-cycle#v0.12.1 --check --target . --both --with-docs
```

`--check` recomputes the hashes and exits non-zero when a file is missing,
changed, or the lock names a different source or tag. It refuses symlinked
targets and paths. `--strict` also fails on files the lock does not name.
Re-run `install` to repair the copy. The npx tarball has no git metadata, so its
lock records the tag and hashes without a commit.

## What is in the box

| Path                       | Purpose                                                                                                  |
| -------------------------- | -------------------------------------------------------------------------------------------------------- |
| `skills/`                  | The eighteen portable skills, one directory per skill; the core profile is eight.                        |
| `CLAUDE.md`                | The workflow contract: five stages, the approval gate, gate-rule resolution, handoffs, token discipline. |
| `AGENTS.md`                | Relative symlink to `CLAUDE.md` for hosts that read that name.                                           |
| `docs/agents/gates/`       | Per-stack check-gate templates, installed as `.claude/rules/<stack>.md`.                                 |
| `docs/agents/tracker.md`   | The tracker interface every adapter implements.                                                          |
| `docs/agents/skills.md`    | Which stage loads which skill, and when.                                                                 |
| `docs/agents/ui.md`        | Choosing the component layer: shadcn/ui or ui-sdk, and how a project declares it.                        |
| `docs/agents/domain.md`    | Glossary and ADR conventions the skills consume.                                                         |
| `docs/agents/review.md`    | CI gate, human risk lane, and generated-artefact review policy.                                          |
| `docs/agents/worktrees.md` | Single versus parallel tickets: worktree layout, per-worktree state, and merge order.                    |
| `docs/agents/prompt.md`    | Copy-paste prompt for running the whole cycle end to end.                                                |
| `adapters/notion/`         | Worked adapter: `ntn` mechanics, schema, and status mapping.                                             |
| `provenance.json`          | One row per skill: path, classification, source, commit, license, license file.                          |
| `UPSTREAM.md`              | The upstream pins behind the adapted and vendored skills.                                                |

Every adapted or vendored skill carries its upstream license text as
`LICENSE.txt` in its skill directory.

## The cycle

1. **Plan** — interview until the work is unambiguous; settle the seams.
2. **Task** — one tracker ticket, then a branch named after it.
3. **Build** — red, green, refactor, in the smallest workspace.
4. **Verify** — one review pass over the diff, findings labeled; the verdict is
   Approve or Request changes, and the risk lane in `docs/agents/review.md`
   decides who must look.
5. **Reset** — a compact handoff kept current, full at stage boundaries: the
   active todo and the exact next command.

Build, Verify, and Reset each run in a fresh context. The only link between
them is one handoff per ticket; the tracker is the record, not the transport
between sessions. Every reply keeps that handoff current — a 12-line rewrite
when state changed, the full format at a stage boundary — so a session can be
forked at any turn or continued in place. The todo list is the shared cursor:
print it at session start and after every status change, and keep the active
stage visible in each reply.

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

| Skill                           | Stage                                  |
| ------------------------------- | -------------------------------------- |
| `grill-with-docs`               | Plan + Task                            |
| `grilling`                      | Plan                                   |
| `domain-modeling`               | Plan + Task — paper trail              |
| `to-spec`                       | Plan + Task — no-interview spec        |
| `notion-cli`                    | Plan + Task (worked tracker adapter)   |
| `tdd`                           | Build                                  |
| `code-review-and-quality`       | Verify                                 |
| `handoff`                       | Reset                                  |
| `diagnosing-bugs`               | On demand — debugging                  |
| `improve-codebase-architecture` | On demand — audits                     |
| `codebase-design`               | On demand — module vocabulary          |
| `security-audit`                | On demand — security review            |
| `pentest`                       | On demand — authorized dynamic testing |
| `shadcn`                        | On demand — frontend                   |
| `ui-sdk`                        | On demand — frontend                   |
| `frontend-design`               | On demand — frontend                   |
| `product-brainstorming`         | Before Plan — optional ideation        |
| `llm-wiki`                      | Before Plan — optional research wiki   |

The first eight rows are the core profile installed by default; the rest are on
demand.

A new interface picks one UI layer: `shadcn` when the components come from the
shadcn registry and carry its styles, `ui-sdk` when `@ui-sdk/core` supplies the
behavior and the app supplies the styles. `frontend-design` guides the visual
direction either way. [`docs/agents/ui.md`](docs/agents/ui.md) compares them,
records how a project declares its choice, and covers switching.

## Adapting the contract

`CLAUDE.md` uses placeholders for the ticket prefix, tracker data source, base
branch, the stacks the repo builds, and one full check gate per stack (narrow
test, typecheck, lint, format, format check, and warning-free build). The `ts`
block is the default; a `rust` block ships beside it with Cargo commands that
deny warnings and an optional `<RUST_SKILL>` to load before the gate. A gate
passes only at zero errors and zero warnings: a warning is a failure to fix,
never something to silence with a higher threshold. A consumer fills in the
blocks it uses and adds its product invariants in an overlay. The kit
deliberately carries no product rules: its skills stay useful in any
repository.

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
