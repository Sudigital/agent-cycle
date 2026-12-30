# Worktrees

Reference for `CLAUDE.md` → **Worktrees**. The contract wins where this page and
the contract disagree.

One checkout is the default: one ticket at a time in the repository directory.
A git worktree adds a second checkout of the same repository on its own branch,
sharing one object database and one set of refs. Nothing else is needed for
parallel tickets: the branch is already the unit of work, and the handoff is
already keyed per ticket.

## Single or parallel

|                    | Single checkout                            | Per-ticket worktrees                                      |
| ------------------ | ------------------------------------------ | --------------------------------------------------------- |
| Tickets in flight  | one                                        | many, independent                                         |
| Directory          | the repository                             | `<WORKTREE_ROOT>/<repo>-<ticket>`                         |
| Branch switching   | `git switch` per ticket                    | none; each checkout keeps its branch                      |
| Handoff            | `$TMPDIR/<ticket>-handoff.md`              | same path per ticket; no two worktrees collide            |
| Disk               | one checkout plus dependencies             | one checkout plus dependencies per worktree               |
| Gates              | one at a time                              | one per worktree, runnable in parallel                    |
| Merge order        | linear                                     | rebase each branch on the merged base                     |
| Failure that bites | an uncommitted edit blocks the next ticket | a gate run before a rebase, or per-worktree state missing |
| Choose when        | the next ticket can wait                   | a ticket waits on review, CI, or the user                 |

Single and parallel are the same five stages, gates, and approval gates; the
choice is layout, never a second workflow.

## Layout

`<WORKTREE_ROOT>` is a sibling of the repository, `<WORKTREE_ROOT>/<repo>-<ticket>`:

```bash
git fetch origin
git worktree add -b feat/AC-12 ../billing-wt/billing-AC-12 origin/main
```

Never put a worktree inside another checkout's tree. Git accepts it, but the
nested checkout is untracked, tools that walk the repository scan it as source,
and `git status` stops being readable. A symlinked worktree or parent is also
refused by the installer, which rejects symlinked targets and paths.

Never check out `<BASE_BRANCH>` in a worktree while the main checkout holds it;
use `--detach` for a throwaway inspection checkout:

```bash
git worktree add --detach ../billing-wt/inspect origin/main
```

## Per-worktree state

A worktree checks out tracked files only. Everything the gates need that is
ignored, generated, or untracked must be created there:

```bash
cd ../billing-wt/billing-AC-12
npm ci                                       # the project's dependency install
git submodule update --init --recursive      # when the repository uses submodules
agent-cycle install --target . --both        # skills only; contract files are tracked
```

- The skills install is per checkout because `.omp/skills`, `.claude/skills`,
  `.skills-lock.json`, and `.agent-cycle-contract.json` are ignored or local. Run
  the profile you want; the lock records it.
- Run dependency installs (`npm ci`, `cargo fetch`, `pnpm install`, etc.) and
  submodule fetches in the foreground and wait for them; they are finite, not a
  server or watcher. `agent-cycle install` and the gates also run in the
  foreground, except the Verify gate run (`docs/agents/review.md` →
  **Background during review**). The gate stamp lives in the worktree's own
  `<git-dir>`, so one worktree's stamp never satisfies another.
- Do not run `--with-docs` again: `CLAUDE.md`, `docs/agents/`, and the gate rules
  are tracked, so they already arrived with the branch.
- Copy env files from the main checkout by hand. Never commit them, and never
  point two worktrees at the same writable database, port, or build cache.
- The first gate runs after these steps, inside the worktree.

## Cycle mapping

| Stage  | Where it runs                                                          |
| ------ | ---------------------------------------------------------------------- |
| Plan   | the main checkout; the ticket does not exist yet                       |
| Task   | creates the ticket, then the worktree and branch in one command        |
| Build  | the ticket's worktree; the handoff's **Next command** starts with `cd` |
| Verify | the same worktree; review `git diff` there                             |
| Reset  | writes `$TMPDIR/<ticket>-handoff.md`, then cleans up after the merge   |
| Merge  | the main checkout; `gh pr merge <n> --squash --delete-branch`          |

Only one worktree holds a given branch, so `git switch` never moves work out
from under another session. A fresh session starts by reading the handoff, which
names the worktree path; it never needs to guess.

## Parallel merges

Parallel branches diverge the moment the first one merges:

1. Open one PR per branch; the create gate and the merge gate are unchanged.
2. Before each merge, `git fetch origin` and rebase that branch on
   `origin/<BASE_BRANCH>`.
3. Re-run the touched stack's gate script after the rebase. A green gate from
   before the rebase proves nothing about the code being merged, and its HEAD
   no longer matches so the stamp is not reused.
4. Merge, then `git branch -d` and remove that worktree.

`gh pr checks` and CI run per branch and per push; no extra setup is needed.

## Cleanup

```bash
git worktree list
git worktree remove ../billing-wt/billing-AC-12   # refuses a dirty tree
git worktree remove --force ../billing-wt/billing-AC-12  # discards untracked output
git worktree prune                                # forget directories deleted by hand
git branch -d feat/AC-12
```

`--force` deletes untracked files in that worktree, including anything the gate
generated. Commit what matters first. Removing a worktree never touches the
shared object database or another checkout.

## Failure modes

| Symptom                                                        | Cause                                        | Fix                                                          |
| -------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------ |
| `fatal: '<branch>' is already used by worktree at '<path>'`    | the branch is checked out elsewhere          | work in `<path>`, or remove that worktree first              |
| `fatal: '<path>' is a missing but already registered worktree` | the directory was deleted by hand            | `git worktree prune`                                         |
| `refusing symlinked target` / `refusing symlinked path`        | the worktree or its parent is a symlink      | create it at a real path                                     |
| Gate passes in one worktree, fails in another                  | per-worktree state was never installed there | install dependencies, submodules, and skills in the worktree |
| `git worktree remove` refuses                                  | dirty tree or untracked generated files      | commit, or use `--force` after checking what it deletes      |
| PR conflicts after another merge                               | parallel branches cut from the same base     | rebase and re-run the gate; do not merge the stale tree      |
| Editor, dev server, or tests bind the same port                | two checkouts started the same service       | run one per port, or stop the other                          |
