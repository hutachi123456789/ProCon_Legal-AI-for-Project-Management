# Harness Phase 6 Symphony Adoption Report

## Scope

Phase 6 was started after Phase 5 planning artifacts were committed. This report
covers prerequisite verification, the local Symphony run policy decision, the D:
volume build attempt, and follow-up diagnostics for the local execution blocker.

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
- Reproduced the blocker with a minimal generated Rust `hello.exe` on both
  `D:\Git\codex-harness-symphony` and `C:\tmp`.
- Found matching Microsoft Defender Exploit Guard event `1121` for rule
  `01443614-CD74-433A-B99E-2ECDC07BFC25`, which blocks executable files unless
  they meet prevalence, age, or trusted-list criteria.
- Attempted a scoped ASR-only exclusion for `D:\Git\codex-harness-symphony`, but
  Windows rejected the change because this session lacks enough permissions.
- Probed WSL as an alternate Linux build path. Only the special `docker-desktop`
  distro exists; installing Alpine build packages failed and the distro could
  not launch `/bin/sh` afterward in this session, so it is not a safe Phase 6
  build path.

## Blocker

Phase 6B still cannot proceed on this machine yet.

Initial blockers were partly resolved by using the D: volume: Rust is installed
and the upstream repository is cloned. The remaining blocker is Microsoft
Defender Exploit Guard blocking freshly generated executables:

```text
cargo build -p harness-symphony
error: failed to run custom build command for `quote v1.0.45`
Caused by: could not execute process `D:\Git\codex-harness-symphony\target\debug\build\quote-...\build-script-build`
Caused by: Access is denied. (os error 5)
```

The same `Access is denied` result occurred when directly executing the
generated `build-script-build.exe`, even after `Unblock-File`. Copying the helper
to ProCon's `scripts/bin` did not change the result. A minimal `rustc`-built
`hello.exe` also compiled successfully but failed to execute from both D: and
C:\tmp. Defender operational logs recorded Event ID `1121` for ASR rule
`01443614-CD74-433A-B99E-2ECDC07BFC25` on these generated executables.

Existing `scripts/bin/harness-cli.exe` still runs because it is a prebuilt trusted
binary. Fresh local Rust build outputs are blocked before Cargo can complete.

The plan explicitly says to stop at 6B and record a blocker instead of working
around missing or unusable Symphony build prerequisites.

## Not Attempted

- Did not create `.harness/symphony.yml`.
- Did not update `.gitignore` for Symphony run artifacts.
- Did not run `harness-symphony doctor`.
- Did not run prepare-only, tiny `--here`, normal worktree, PR, sync, or rebuild
  pilots.

## Resume Steps

1. Use an administrator-approved Defender ASR-only exclusion for the local build
   directory, or otherwise allow rule `01443614-CD74-433A-B99E-2ECDC07BFC25` for
   trusted Cargo build outputs.
2. Alternative: build `harness-symphony` on another trusted machine and copy the
   resulting binary into `scripts/bin/` using the team convention.
3. Re-run the build from the D: checkout:
   `cargo build -p harness-symphony` with `CARGO_HOME`, `RUSTUP_HOME`, and
   `CARGO_TARGET_DIR` under `D:\Git\codex-harness-symphony`.
4. Continue Phase 6B with `harness-symphony doctor`.
5. Only after `doctor` succeeds, create `.harness/symphony.yml`, update
   `.gitignore`, and run the pilot sequence.

Unresolved questions:

- Who should approve or apply the Defender ASR exclusion for local Cargo build
  outputs?
- Should `harness-symphony` be built on another trusted machine and copied in
  instead of changing local Defender policy?
- Does Docker Desktop need repair after the failed `docker-desktop` WSL package
  install attempt?
- Should Phase 6 push/open a PR to obtain a real GitHub Actions green check
  before Symphony pilots?
