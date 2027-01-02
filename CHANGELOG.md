# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.16.0] - 2027-01-02

### Added

- **Internal planning docs.** Wayfinder maps/decisions and `to-spec` specs now
  live under `docs/planning/<effort-slug>/` (`MAP.md`, `NNNN-<slug>.md`,
  `spec.md`); `docs/agents/planning.md` defines the format. Only `to-tickets`
  publishes work tickets to the tracker (`CLAUDE.md`, tracker docs, Notion
  adapter, and skills updated).
- **Per-step gate timeouts.** `docs/agents/gate-runner.mjs` accepts `timeoutMs`
  per step in `gate.config.json` or `--step-timeout <seconds>` (default 300s),
  kills the step process group on timeout, fails with `timed out after Xs`, and
  records a failed stamp.

### Changed

- **Foreground-only gates.** Removed the Verify background-gate exception
  across `CLAUDE.md`, `docs/agents/`, and skills; the gate runs in the
  foreground and reports stamp reuse (`reusing passed`) itself.
- **Leaner agent context.** Compacted `CLAUDE.md`, `docs/agents/prompt.md`,
  and `skills/code-review-and-quality/SKILL.md`, removed duplicated review
  instructions, and added token discipline (range reads, bounded output, no
  log/stamp dumps).

## [0.15.2] - 2026-12-31

### Changed

- **Release from merged `dev`.** Re-cut the release from PR #12's squash merge
  commit (`6624cd9`) on `dev`; runtime files match `v0.15.1`, with no functional
  changes.

## [0.15.1] - 2026-12-31

### Changed

- **PR status comments use plain-text `[x]` rows.** The approved review comment
  template no longer uses Markdown task-list syntax (`- [x]`), which GitHub
  renders as editable checkboxes users can toggle. Rows are written as `[x]`
  with no bullet or list marker; the rule is documented in `CLAUDE.md`, the
  prompt/review/skills docs, and `skills/code-review-and-quality/SKILL.md`.

## [0.15.0] - 2026-12-30

### Added

- **Single gate script with HEAD stamp reuse.** `docs/agents/gate-runner.mjs`
  and `gate.config.json` define one ordered gate per stack that stops on the
  first non-zero exit or warning/error output, logs each step, and writes a
  passed stamp at `<git-dir>/agent-cycle-gate-<stack>.json` keyed by HEAD,
  worktree digest, and step list. A matching passed stamp is reused instead of
  rerunning; changed files, commits, failed runs, or step changes invalidate it.
  CI, release, and `package.json` all call the same `npm run gate`.
- **Verify gate runs in the background while the diff is read**, started before
  reading the diff and collected before the verdict; the only background
  exception.
- **Installer security and tarball fixtures** extracted into
  `scripts/check-fixtures.mjs` and run as the gate build step.
- **Install audit.** Installing the contract or the first cycle in a newly
  adopted repo audits `core.hooksPath`, `.husky/`, `lint-staged`, pre-commit
  hooks, and workflows, then asks in one form before reducing CI or removing
  husky hooks.

### Changed

- **Review collapsed to four todos with conditional lanes.** Compact is the
  default: correctness against the handoff acceptance criteria, readability and
  architecture always, security and performance only when the diff touches a
  governed surface. Full five-axis + `REVIEW-REFERENCE.md` only for risk-lane
  changes, diffs over ~1000 changed lines, or disputed findings; oversized
  non-mechanical or risk-lane changes route to human review.
- **Stage handoff carries acceptance criteria and out-of-scope verbatim**, so
  Verify reviews without tracker fetches until the single tick/comment pass.
  Findings are fixed in one batch with one gate rerun on the new HEAD.
- **CI checks job is one `npm run gate` call**; release runs the same gate.
- **Approved PR comment records the gate stamp** (HEAD + worktree digest,
  reused or ran) alongside the per-step checklist.

## [0.14.0] - 2026-12-29

### Changed

- **Fast path for direct requests.** `CLAUDE.md` now sends a concrete fix,
  tweak, update, or refactor straight to reading the named files, editing,
  running the touching checks, and reporting — no interview, spec, tracker
  page, ticket, branch, or PR unless the user asks. The five-stage cycle remains
  for work that needs a ticket or spans sessions.
- **Foreground execution instead of 10 s caps and footer offload.** Finite
  commands (tests, builds, installs, gates, tracker calls) run in the agent's
  foreground and are awaited. Only dev servers, watch modes, interactive
  prompts, and external CI waits go to the user footer. Removed the mandatory
  fresh context per stage.
- **Full gate is a stop-on-first-failure sequence.** The gate runs narrow test
  → typecheck → lint → format → format-check → build in one ordered run that
  stops at the first non-zero exit or warning/error output; `docs/agents/gates/`
  ships a `run_step` bash template that fails on both. A warning or skipped
  step fails the gate; never report "passed" on partial output.
- **Review is a fixed eight-item todo checklist** with a concrete `done` output
  per item (diff, correctness, readability/architecture, security, performance,
  full gate, tick criteria, verdict/comment) and never blocks on an external
  wait.
- **Every Approved PR comment shows the full-gate checklist** with one
  `- [x]` row per step and its exit code; the merge gate requires every row
  checked.
- Core skills trimmed and synced to the contract: `handoff`, `tdd`,
  `code-review-and-quality`, `grilling`, `grill-with-docs`, `to-spec`,
  `to-tickets`, `wayfinder`, `notion-cli`.

## [0.13.3] - 2026-12-29

### Fixed

- **`to-tickets` target confirmation.** `/skill:to-tickets` now resolves any
  prompt-supplied tracker page id, URL, or ticket reference as the current
  target candidate, searches for existing matches when none is supplied, and
  requires a mandatory existing-versus-new target confirmation for every slice
  before any tracker write. An unresolved prompt reference stops the run
  instead of creating a replacement page, and breakdown approval no longer
  implies permission to write.

### Changed

- `skills/to-tickets/SKILL.md` adds read-only **Resolve target** and mandatory
  **Confirm target** steps; `docs/agents/tracker.md` records the second approval
  gate, the `find` ticket-reference input, target resolution in Lifecycle, and
  supplied-reference-first plus archived-page restoration in Recovery.
- `CLAUDE.md` Task stage, `docs/agents/skills.md`, `docs/agents/prompt.md`, and
  the README cycle and skill overview now describe the same target confirmation
  gate and prompt-task-id rule.

## [0.13.2] - 2026-12-28

### Changed

- **Release from merged `dev`.** Re-cut the release from the PR #7 squash
  merge commit (`38a7bb2`) on `dev`; runtime files match `v0.13.1`, with no
  functional changes.

## [0.13.1] - 2026-12-28

### Changed

- **CI cost reduction.** `ci.yml` no longer runs on tags (the release workflow
  validates tags), cancels superseded PR/branch runs with concurrency, runs the
  full gate once on Node 20 with Node 22/24 compatibility `npm test` jobs (no
  dependency reinstall, fail-fast), and skips duplicate CI for PR merge/squash
  commits while direct pushes still run. Added the CI economy audit rule to
  `CLAUDE.md` and `docs/agents/prompt.md`.

## [0.13.0] - 2026-12-28

### Added

- **Platform bases and on-demand layers.** Shared cycle skills stay in the core
  profile; separated design/UI skills install only by flag. `--platform
  fullstack` adds `frontend-design` and `frontend-design-web`; `--platform
  mobile` adds `frontend-design` and `frontend-design-mobile`. UI layers
  (`shadcn`/`ui-sdk`, `building-native-ui`/`tamagui`/`material-design-3-ui`)
  stay on demand because a project picks one; `--core --skill` and `--platform
  ... --skill` add them without pulling the rest of the kit. `--check` asserts
  the selected profile.
- **Mobile skills.** `building-native-ui` (Expo Router and native UI),
  `tamagui` (component system and tokens), and `material-design-3-ui`
  (Material 3 rules) join the kit with provenance pins and licenses.
- **Shared and separated design skills.** `frontend-design` is now the
  platform-neutral shared skill; `frontend-design-web` carries browser rules and
  `frontend-design-mobile` carries native touch, safe-area, navigation, motion,
  and accessibility rules.
- **`to-tickets` and `wayfinder` from mattpocock/skills.** `to-tickets` slices a
  spec or conversation into vertical-slice work tickets with blocking edges;
  `wayfinder` charts a multi-session effort as a map of decision tickets.
  `to-tickets` joins the core profile (nine shared skills); `wayfinder` is an
  optional on-demand skill (`--core --skill wayfinder`).
- **Upstream-aligned pipeline.** `grill-with-docs` writes `GLOSSARY.md` and
  `docs/adr/` locally and creates no tracker page; `to-spec` publishes a Spec
  page into the tracker; `to-tickets` publishes the vertical-slice work tickets
  with blocking edges; Build works one frontier ticket at a time.

### Fixed

- **Approved spec = ticket = delivery.** Each skill's gate approves the drafted
  artifact body; `create` writes it verbatim; Build and Verify read the work
  ticket and its parent Spec page through the tracker adapter instead of
  starting from a handoff summary while forbidding the tracker. Work tickets
  carry `What to build`, `Acceptance criteria` checkboxes, and `Blocked by`.
- **Notion body writes.** `skills/notion-cli` and the Notion adapter no longer
  claim a nonexistent `ntn pages update` or call `ntn pages edit` an append:
  `edit` replaces the whole page body. Append with
  `PATCH v1/blocks/<id>/children`; tick `to_do` blocks; map the six canonical
  lifecycle statuses in `adapters/notion/triage.md`; map `appendPlan` and `tick`
  in the adapter table.

### Changed

- `CLAUDE.md`, `docs/agents/tracker.md` (Spec pages, work tickets, Wayfinding
  operations, `replaceBody`), `docs/agents/ui.md`, `docs/agents/skills.md`,
  `docs/agents/prompt.md`, `adapters/notion/`, `skills/notion-cli`, and
  `skills/handoff`, `skills/tdd`, `skills/code-review-and-quality`,
  `skills/grill-with-docs`, and `skills/to-spec` align with the platform split,
  `to-spec` → `to-tickets` pipeline, and ticket-as-approved-spec contract.
- **Todo and foreground execution.** `CLAUDE.md` now makes the visible todo list
  the only work queue (start `in_progress`, mark `done` immediately, no stale
  item at reply time) and forbids background commands, daemons, poll loops, and
  agents spawned to watch/wait/continue; one active todo at a time, with
  immediate read-only delegation only. Every reply ends with a user-facing
  footer handing the next command to the user (`**You run:** <command>` or
  `none`), separate from the `handoff` skill file. The agent runs only short
  finite commands itself (non-interactive, finishes in seconds, ≤10 s timeout);
  long builds, installs, full suites, watch/server modes, CI/external waits,
  and interactive commands are never started and go in that footer, and the CI
  "wait when asked" exception is removed. `grill-with-docs`, `to-spec`,
  `to-tickets`, `wayfinder`,
  `tdd`, `code-review-and-quality`, `handoff`, the prompt, and the docs
  reinforce the rule; `wayfinder` research now runs foreground one ticket at a
  time instead of parallel background subagents.
- **Token and overlap cleanup.** Core profile trimmed to nine skills
  (`wayfinder` on demand); `docs/agents/tracker.md` is the single source for
  artifact body templates and lifecycle, so `to-spec`, `to-tickets`,
  `wayfinder`, `grill-with-docs`, `notion-cli`, and the Notion adapter no
  longer duplicate them; `code-review-and-quality` condenses its five-axis list
  and points to `REVIEW-REFERENCE.md`; `frontend-design` moves calibration and
  copywriting details to `references/` loaded only when named. Documented
  install-time on-demand selection and runtime progressive disclosure.

## [0.12.1] - 2026-12-24

### Added

- `docs/agents/ui.md`: the UI-layer comparison — what `shadcn` and `ui-sdk` each
  add, how a project declares its choice, the install flags, the rules both
  share, and how to switch. `--with-docs` installs it with the contract.

### Changed

- `CLAUDE.md`, `README.md`, and `docs/agents/skills.md` link the new page.

## [0.12.0] - 2026-12-24

### Added

- `ui-sdk`, the vercel-labs skill for behavior-first interfaces: components in
  React, Vue, Svelte, Solid, web components and Angular, custom components built
  from `@ui-sdk/core`, agent readiness, and keyboard, focus, ARIA, server
  rendering and right-to-left tests. Vendored from `vercel-labs/ui`.
- The frontend guidance now offers a choice: `shadcn` for a registry-backed
  styled system, `ui-sdk` for unstyled behavior primitives styled by the app.

## [0.11.0] - 2026-12-21

### Added

- **Delegation** in `CLAUDE.md`: no subagent for the diff review, a gate, or any
  CI/CD check, and none spawned to watch or wait in the background — a delegated
  job leaves the harness waiting with no reply, so the status is reported in the
  same turn as the run.
- **Speed** in `CLAUDE.md`: one read/edit pass per change with the gate run once
  after the last edit, no narration before a step, answer instead of asking, one
  small form per round, and stop at done.

### Changed

- Verify reads the `git diff` itself, the merge gate reports check status
  instead of spawning a watcher, and `## Handoff` §5 points a delegated check
  back at **Delegation**.

## [0.10.0] - 2026-12-21

### Added

- **Worktrees** in `CLAUDE.md` plus `docs/agents/worktrees.md`: one checkout per
  ticket, the untracked state a fresh worktree must install, and the rebase and
  merge order for parallel branches.
- `docs/agents/prompt.md` carries a worktree input and `cd`s into the ticket's
  worktree.

### Changed

- Verify closes the loop: once every finding is fixed and the checks are green,
  `code-review-and-quality` edits the PR status comment to **Approved** in place
  (never a second comment) and asks the user for merge approval in one form;
  the merge still needs the explicit yes.
- Token audit: `CLAUDE.md` −184 tokens, `code-review-and-quality` −277, `handoff`
  −153, `notion-cli` −202 with a new `REFERENCE.md` loaded on demand; the kickoff
  prompt no longer preloads four on-demand docs before Plan.

## [0.9.0] - 2026-12-20

### Changed

- `code-review-and-quality` splits into an operational `SKILL.md` and an
  on-demand `REVIEW-REFERENCE.md`; Verify loads ~2.9k fewer tokens.
- `grill-with-docs` no longer reads `docs/agents/skills.md`; the interview form
  and frontend-skill trigger now live in `CLAUDE.md`. Plan loads ~2.1k fewer
  tokens.
- `docs/agents/tracker.md` keeps the interface in ~1.5k tokens.
- `CLAUDE.md` is trimmed to ~2.9k tokens; browser-relay and Drizzle procedures
  move to `docs/agents/`, and the CI-wait rule is explicit.

## [0.8.0] - 2026-12-12

### Changed

- Per-stack check gates move out of `CLAUDE.md` into
  `docs/agents/gates/{ts,rust}.md`, installed as `.claude/rules/<stack>.md`.
  Claude Code loads a stack's rule only when a change touches its `paths`;
  hosts without path-scoped rules read the same file for the touched stack.
  `--with-docs` installs the rules, and `docs/agents/gates/` is kept out of the
  `docs/agents/` copy so the gate has one source.
- `code-review-and-quality` names the stack's dependency audit (`npm audit`,
  `cargo audit`, `pip-audit`) instead of only the npm command.

## [0.7.0] - 2026-12-12

### Added

- Per-stack check gates in the contract: `<STACKS>` names the stacks a repo
  builds, and each stack fills a complete gate (narrow test, typecheck, lint,
  format, format check, build). A gate passes only at zero errors and zero
  warnings; a warning is a failure to fix, never something to silence with a
  higher threshold. The `ts` block keeps `<TEST_COMMAND>` through
  `<FORMAT_CHECK_COMMAND>` and adds `<BUILD_COMMAND>`; the `rust` block adds
  `<RUST_TEST_COMMAND>`, `<RUST_CHECK_COMMAND>`, `<RUST_LINT_COMMAND>`,
  `<RUST_FORMAT_COMMAND>`, `<RUST_FORMAT_CHECK_COMMAND>`, `<RUST_BUILD_COMMAND>`
  (all compiler steps deny warnings), and the optional `<RUST_SKILL>` loaded
  before Build and Verify on a Rust change.

## [0.6.0] - 2026-12-11

### Added

- `domain-modeling`, the active glossary and ADR discipline; `grill-with-docs`
  now reads it before writing the paper trail.
- `to-spec`, the no-interview Task fast path: synthesize the settled
  conversation into one spec ticket and hand it to Build.

### Changed

- The installer defaults to the **core profile**: the eight skills the cycle
  reads. `--all` installs every skill; `--skill <name>` is repeatable and
  comma-separable and replaces the previous profile. The lock records the
  selection; `--check` with no profile follows it, and an explicit profile
  asserts against it. Locked skill names are validated before use.
- `docs/agents/domain.md` caps the glossary, ADR, and spec sizes. Verify loads
  only the diff, the ticket's spec, and the linked ADR ids.
- The optional free-text field on every interview and Q&A form is now labeled
  **Ask me anything**; its behavior is unchanged.

## [0.5.2] - 2026-12-10

### Fixed

- Reverted the harness edit to the adapted `code-review-and-quality` skill; the
  review-status rule stays in the repo-owned contract, prompt, and review
  policy, so the adapted upstream prose is unmodified.

## [0.5.1] - 2026-12-10

### Added

- The review keeps findings in the handoff while any is open and posts a PR
  status comment only after every finding is fixed, then as **Approve**, in
  `CLAUDE.md`, the review skill, the prompt, and the review policy.

## [0.5.0] - 2026-12-10

### Added

- A browser-relay form policy in `CLAUDE.md` and the copy-paste prompt: attach
  only with an explicit target, fill with real input events, never submit or
  upload, leave legal, equity, banking, and declaration controls alone, and
  report truncation and newly revealed fields.

## [0.4.1] - 2026-12-03

### Changed

- Compressed the five-stage contract to the gate and owning skill per stage; the
  detailed playbook stays in `grill-with-docs`, `tdd`, `code-review-and-quality`,
  and `handoff`.

## [0.4.0] - 2026-12-03

### Changed

- The handoff stays current before every reply without a full rewrite: a
  state-changing turn writes a compact 12-line turn handoff with derived
  ticket, branch, and files, and every stage boundary writes the full 40-line
  format. A delegated agent returns a `## Handoff` block instead of writing the
  shared file; the parent folds it in. The every-turn rule is stated once in
  `CLAUDE.md`; the skill owns both formats.

## [0.3.1] - 2026-11-29

### Changed

- Refreshed the vendored pins to their upstream HEADs: `diagnosing-bugs`,
  `improve-codebase-architecture`, and `codebase-design` from
  `mattpocock/skills`, plus `shadcn` and `frontend-design`. Only shadcn's
  screenshot assets changed; the new `domain-modeling` cross-reference stays
  prose because the kit does not ship that skill.

## [0.3.0] - 2026-11-29

### Added

- `scripts/check-release.mjs` and the tag-triggered `Release` workflow: the
  package version, every README install pin, the changelog section and link, and
  the pushed tag must agree before a GitHub Release is created.
- `scripts/check-skill-refs.mjs`: every `skill://` and `/skill:` reference in
  the contract and docs must resolve, the skills table must match `skills/`, the
  stated skill count must match, and `.omp/skills` must not be tracked.
- A maintenance lane in `CLAUDE.md` and the review policy for mechanical,
  reversible housekeeping changes.
- Checker fixtures under `scripts/*.test.mjs` for the release, reference, and
  provenance rules.
- `package-lock.json` for reproducible installs, Dependabot updates, and pinned
  action commits.
- A Node 20/22/24 CI matrix, `.nvmrc`, and README status badges.
- Branch protection on `dev`: pull requests require CI, and force-pushes and
  deletion are blocked.
- A pull-request creation gate: the agent asks before pushing a task branch or
  opening a PR, with one pull request per ticket.
- An optional `notes` field on every interactive form, so the user can ask a
  question before submitting.
- `scripts/sync-skills.mjs` with `--check` and `--write`, `upstreamPath` pins in
  `provenance.json`, and the weekly `Upstream` workflow: report vendored skills
  that fell behind their source and refresh them into a reviewable diff. Adapted
  skills stay manual ports.

### Changed

- `provenance.json` no longer requires `source`, `commit`, or `licenseFile` for
  `repo-owned` skills; their license defaults to the repository's MIT.
- `.omp/skills/` is gitignored as an install target, never a second skill tree.
- `LICENSE` is the canonical MIT text, so GitHub detects it; third-party terms
  stay in `THIRD-PARTY-NOTICES.md`.
- `SECURITY.md` tracks the latest minor and the `dev` integration branch.
- The `Release` workflow runs the test suite and formatting before it publishes.
- Every stage boundary writes the handoff, even when the next phase continues in
  the same context; a boundary that waits on the user proposes a fresh session
  from it.
- Drizzle migrations are renamed to a deterministic
  `<sequence>_<snake_case>.sql` and never keep the generator's random suffix.

## [0.2.0] - 2026-11-19

### Added

- `skills/product-brainstorming`: vendored manual-only ideation sparring
  partner from `anthropics/knowledge-work-plugins`, pinned in `provenance.json`,
  `UPSTREAM.md`, and `THIRD-PARTY-NOTICES.md`.
- `skills/llm-wiki`: repo-owned manual-only wiki maintainer for `docs/wiki/`,
  with `ingest`, `query`, and `lint` under index-first, citation-first token
  rules.
- `CLAUDE.md`: `/skill:product-brainstorming` and `/skill:llm-wiki` as optional
  pre-coding steps that never replace the Plan interview.
- `docs/agents/review.md`: the CI gate, the human risk lane, and the
  generated-artefact review policy.
- Tracker ticket-body contract: mandatory description, acceptance criteria,
  one checklist item per plan step, a verify command, and a close block. The
  `done` gate requires every step ticked and a merged-PR link.
- `appendBody` in the tracker interface, plus the Notion `Description` and
  `in_trash` write paths.
- `docs/agents/prompt.md`: a copy-paste prompt that carries a fresh agent
  session through the full five-stage cycle.

### Changed

- `grill-with-docs`, `tdd`, and `code-review-and-quality` write and verify the
  ticket body and its acceptance criteria.
- `domain.md` places ADR writing on the ticket branch after the ticket exists.
- `CONTRIBUTING.md` documents how a consumer fork upstreams generic changes.
- Handoffs start from the handoff alone: 40-line cap, stat-diff staleness, a
  next-step pointer, and no transcript or plan replay.
- Todos are the shared cursor: printed at session start and after status
  changes, with the active stage in every reply.
- A merge now requires an approving review and explicit user approval; the
  agent never self-merges.
- Context discipline is explicit in the contract and prompt: handoff-only,
  stat-diff and range reads, capped tool output, batched calls, concise answers,
  and a soft stage budget.

## [0.1.1] - 2026-11-15

### Added

- `--with-docs` installs `CLAUDE.md`, `docs/agents/`, and `adapters/` into a
  fresh project root alongside the skills, with a separate
  `.agent-cycle-contract.json` lock. It refuses to overwrite existing paths.
- `--strict` makes `--check` fail on any file the lock does not name.
- Every adapted or vendored skill now carries its upstream license text as
  `LICENSE.txt`; the provenance checker requires a complete MIT or Apache-2.0
  text and a matching notice.
- CI now proves tamper detection, escaping lock rejection, symlink refusal, and
  installation from the packed tarball.

### Fixed

- The installer confines every lock path to `--target`, rejects absolute and
  `..` entries before writing, refuses symlinked targets and destination paths,
  and never follows a symlink when writing or pruning.
- `grill-with-docs` and `handoff` are recorded as adapted from
  `mattpocock/skills` at the pinned commit instead of repo-owned, matching the
  upstream lineage and MIT notice.
- The README quick start installs the contract the skills reference, and the
  commit caveat for tarball installs is documented.

[0.14.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.14.0
[0.13.3]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.13.3
[0.13.2]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.13.2
[0.13.1]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.13.1
[0.13.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.13.0
[0.12.1]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.12.1
[0.12.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.12.0
[0.11.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.11.0
[0.10.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.10.0
[0.9.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.9.0
[0.8.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.8.0
[0.7.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.7.0
[0.6.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.6.0
[0.5.2]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.5.2
[0.5.1]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.5.1
[0.5.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.5.0
[0.4.1]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.4.1
[0.4.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.4.0
[0.3.1]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.3.1
[0.3.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.3.0
[0.2.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.2.0
[0.1.1]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.1.1

## [0.1.0] - 2026-11-15

### Added

- Thirteen portable agent skills under `skills/`, covering the Plan → Task →
  Build → Verify → Reset cycle and on-demand debugging, architecture, security,
  pentest, and frontend work.
- `CLAUDE.md`, the workflow-only contract with placeholders for ticket prefix,
  tracker data source, base branch, and project commands; `AGENTS.md` as a
  relative symlink.
- `docs/agents/tracker.md`, an adapter-neutral tracker interface, plus the
  worked `adapters/notion/` implementation with schema and triage mapping.
- `bin/agent-cycle.mjs`: a dependency-free copy-in installer that writes
  `.skills-lock.json` with source, ref, commit, and SHA-256 per file, and
  `--check` verification.
- `scripts/check-provenance.mjs`: validates every skill's provenance, the
  third-party notices, and the absence of consumer-specific strings.
- CI for provenance, an installer fixture, and formatting; `.oxfmtrc.json`
  excludes skill prose from the formatter.
- Governance: README, MIT `LICENSE`, `THIRD-PARTY-NOTICES.md`, `CONTRIBUTING.md`,
  Contributor Covenant 2.1, `SECURITY.md`, issue templates, and a pull request
  template.

[0.1.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.1.0
[0.16.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.16.0
[0.15.2]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.15.2
[0.15.1]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.15.1
[0.15.0]: https://github.com/Sudigital/agent-cycle/releases/tag/v0.15.0
