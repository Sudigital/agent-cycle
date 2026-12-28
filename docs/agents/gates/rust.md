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
conventions skill first when one is installed. The gate passes only at zero
errors and zero warnings, build included; a warning fails it, so fix the cause
rather than allowing a lint. The agent runs a command from this table itself only
when it is short and finite (non-interactive, finishes in seconds, ≤10 s
timeout); any longer command, install, watch mode, or waiting task goes to the
user in the footer.

| Placeholder                   | Meaning                                   | Example                                                    |
| ----------------------------- | ----------------------------------------- | ---------------------------------------------------------- |
| `<RUST_TEST_COMMAND>`         | Narrow test command for one file or crate | `RUSTFLAGS="-D warnings" cargo test -p <crate> <filter>`   |
| `<RUST_CHECK_COMMAND>`        | Typecheck command                         | `RUSTFLAGS="-D warnings" cargo check --all-targets`        |
| `<RUST_LINT_COMMAND>`         | Scoped lint command                       | `cargo clippy --all-targets --all-features -- -D warnings` |
| `<RUST_FORMAT_COMMAND>`       | Format command                            | `cargo fmt`                                                |
| `<RUST_FORMAT_CHECK_COMMAND>` | Non-mutating format check                 | `cargo fmt --check`                                        |
| `<RUST_BUILD_COMMAND>`        | Build command, warnings denied            | `RUSTFLAGS="-D warnings" cargo build --all-targets`        |
