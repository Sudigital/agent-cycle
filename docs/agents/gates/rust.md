---
paths:
  - "**/*.rs"
  - "**/Cargo.toml"
  - "**/Cargo.lock"
---

# Rust / Cargo gate

Fill the table once per consumer and delete the rows the repo does not use. This
rule loads when a change touches these paths; run it only for that change, and
run another stack's rule too when its paths also match. Load the host's Rust
conventions skill first when one is installed.

**The full gate is the whole sequence below, in one gate script.** Define it
once as `<GATE_COMMAND>` (for example `cargo xtask gate` or
`node docs/agents/gate-runner.mjs --stack rust --config gate.config.json`); the
agent, CI, and release call that command, never the steps directly. Stop on the
first failed step — do not continue to later steps, do not call the gate passed,
and do not hand the turn to the user. Fix the cause and start the gate again
from step 1. A warning is a failure just like an error: increase no threshold,
allow no lint, silence no warning. When the sequence exits 0, the gate passed
and every row can be marked passed.

| Step | Placeholder                   | Meaning                                   | Example                                                    |
| ---- | ----------------------------- | ----------------------------------------- | ---------------------------------------------------------- |
| 1    | `<RUST_TEST_COMMAND>`         | Narrow test command for one file or crate | `RUSTFLAGS="-D warnings" cargo test -p <crate> <filter>`   |
| 2    | `<RUST_CHECK_COMMAND>`        | Typecheck command                         | `RUSTFLAGS="-D warnings" cargo check --all-targets`        |
| 3    | `<RUST_LINT_COMMAND>`         | Scoped lint command                       | `cargo clippy --all-targets --all-features -- -D warnings` |
| 4    | `<RUST_FORMAT_COMMAND>`       | Format command                            | `cargo fmt`                                                |
| 5    | `<RUST_FORMAT_CHECK_COMMAND>` | Non-mutating format check                 | `cargo fmt --check`                                        |
| 6    | `<RUST_BUILD_COMMAND>`        | Build command, warnings denied            | `RUSTFLAGS="-D warnings" cargo build --all-targets`        |

Put the whole sequence in the stack's gate script using
`docs/agents/gate-runner.mjs` and `gate.config.json` (see `ts.md` for the
`gate.config.json` + `package.json` wiring), substituting the `<RUST_*>` rows
and keeping `-D warnings` on every Cargo command. The runner scans for
warning/error output, writes a passed stamp under `<git-dir>`, and reuses it
while HEAD, worktree digest, and steps match (`docs/agents/review.md` →
**Once per HEAD**). A non-zero exit, warning/error output, or skipped step fails
the gate; fix the cause and rerun from step 1. Run the whole sequence yourself
and wait; only the Verify gate run uses the background exception, and only a
watch mode, dev server, or interactive command goes to the user in the footer.
Never report "passed" from partial output.
