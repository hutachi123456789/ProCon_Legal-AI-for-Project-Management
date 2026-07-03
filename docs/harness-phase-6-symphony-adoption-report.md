# Harness Phase 6 Symphony Adoption Report

## Scope

Phase 6 was started after Phase 5 planning artifacts were committed. This report
covers prerequisite verification, the local Symphony run policy decision, and a
second build attempt using the D: volume.

## Completed

- Verified current branch state before Phase 6 work.
- Confirmed Phase 4/5 local validation exists: API tests, serial lint/typecheck,
  CI workflow file, product-agent matrix rows, and Harness traces.
- Added `docs/decisions/0012-symphony-run-policy-for-procon.md`.
- Recorded the Symphony tooling blocker in Harness backlog.
- Updated `US-SYM-001` evidence with the current blocker.
- Installed a local Rust toolchain under `D:\Git\codex-harness-symphony`:
  - `cargo 1.96.1 (356927216 2026-06-26)`
  - `rustc 1.96.1 (31fca3adb 2026-06-26)`
- Cloned `hoangnb24/repository-harness` branch `develop` under
  `D:\Git\codex-harness-symphony\repository-harness` at commit `5a0a62a`.
- Confirmed upstream releases currently provide prebuilt `harness-cli` assets,
  not `harness-symphony` assets.

## Blocker

Phase 6B still cannot proceed on this machine yet.

Initial blockers were partly resolved by using the D: volume: Rust is installed
and the upstream repository is cloned. The remaining blocker is Cargo execution
of generated build helper binaries:

```text
cargo build -p harness-symphony
error: failed to run custom build command for `quote v1.0.45`
Caused by: could not execute process `D:\Git\codex-harness-symphony\target\debug\build\quote-...\build-script-build`
Caused by: Access is denied. (os error 5)
```

The same `Access is denied` result occurred when directly executing the
generated `build-script-build.exe`, even after `Unblock-File`. Copying the helper
to ProCon's `scripts/bin` did not change the result. Existing
`scripts/bin/harness-cli.exe` still runs, so this appears specific to newly
compiled/generated helper binaries in the current Windows execution policy.

The plan explicitly says to stop at 6B and record a blocker instead of working
around missing or unusable Symphony build prerequisites.

## Not Attempted

- Did not create `.harness/symphony.yml`.
- Did not update `.gitignore` for Symphony run artifacts.
- Did not run `harness-symphony doctor`.
- Did not run prepare-only, tiny `--here`, normal worktree, PR, sync, or rebuild
  pilots.

## Resume Steps

1. Allow execution of Cargo-generated build helper binaries, or build
   `harness-symphony` on a machine without that execution restriction.
2. Re-run the build from the D: checkout:
   `cargo build -p harness-symphony` with `CARGO_HOME`, `RUSTUP_HOME`, and
   `CARGO_TARGET_DIR` under `D:\Git\codex-harness-symphony`.
3. Place or symlink the binary under `scripts/bin/` using the team convention.
4. Continue Phase 6B with `harness-symphony doctor`.
5. Only after `doctor` succeeds, create `.harness/symphony.yml`, update
   `.gitignore`, and run the pilot sequence.

Unresolved questions:

- What local policy is blocking execution of Cargo-generated `build-script-build.exe` files?
- Should `harness-symphony` be built on another trusted machine and copied in,
  or should the local Windows execution policy be adjusted?
- Should Phase 6 push/open a PR to obtain a real GitHub Actions green check
  before Symphony pilots?
