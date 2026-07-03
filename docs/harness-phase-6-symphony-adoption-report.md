# Harness Phase 6 Symphony Adoption Report

## Scope

Phase 6 was started after Phase 5 planning artifacts were committed. This report
covers prerequisite verification, the local Symphony run policy decision, the D:
volume build, local Symphony configuration, and the remaining readiness blocker.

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
- After an administrator-approved local allowance, `cargo build -p
  harness-symphony` completed successfully under
  `D:\Git\codex-harness-symphony`.
- Built the matching upstream `harness-cli` under the same D: target directory.
- Confirmed `D:\Git\codex-harness-symphony\target\debug\harness-symphony.exe`
  runs and exposes the expected `doctor`, `config`, `work`, `run`, `sync`, and
  PR commands.
- Added `.harness/symphony.yml` using the Codex adapter, `single_active_run:
  true`, PR creation mode `ask`, and tiny-only `--here` allowance.
- Added `.symphony/` to `.gitignore`.
- Probed WSL as an alternate Linux build path. Only the special `docker-desktop`
  distro exists; installing Alpine build packages failed and the distro could
  not launch `/bin/sh` afterward in this session, so it is not a safe Phase 6
  build path.

## Blocker

Phase 6B can now build and run the `harness-symphony` binary from the D: build
directory, but the pilot sequence still cannot proceed yet.

The current blocker is the repo-local `scripts/bin/harness-cli.exe`. Symphony
doctor requires `scripts/bin/harness-cli` to support `HARNESS_DB_PATH` isolation
and operation-log changesets. The current ProCon binary is older and fails those
checks:

```text
[FAIL] HARNESS_DB_PATH - harness-cli did not isolate writes to HARNESS_DB_PATH
[FAIL] operation log - harness-cli did not write an operation log
```

The matching upstream `harness-cli.exe` was built successfully under D:, but a
copy placed under `C:\ProCon_Legal-AI-for-Project-Management\scripts\bin` is
blocked by Microsoft Defender Exploit Guard with `Access is denied`. A symlink
from the repo to the D: binary was also unavailable because creating symlinks
requires administrator privileges in this session.

The plan explicitly says to stop at 6B and record a blocker instead of working
around missing or unusable Symphony prerequisites.

## Not Attempted

- Did not replace `scripts/bin/harness-cli.exe` because the copied newer binary
  is blocked from executing under the repo path.
- Did not run prepare-only, tiny `--here`, normal worktree, PR, sync, or rebuild
  pilots.

## Resume Steps

1. Allow trusted binaries copied into
   `C:\ProCon_Legal-AI-for-Project-Management\scripts\bin`, or apply the same
   administrator-approved Defender ASR allowance to the ProCon repo path.
2. Copy the rebuilt upstream `harness-cli.exe` from
   `D:\Git\codex-harness-symphony\target\debug\harness-cli.exe` to
   `scripts/bin/harness-cli.exe`.
3. Re-run
   `D:\Git\codex-harness-symphony\target\debug\harness-symphony.exe doctor --repo-root C:\ProCon_Legal-AI-for-Project-Management`.
4. Only after `doctor` succeeds, run the prepare-only, tiny `--here`, normal
   worktree, PR, sync, and rebuild pilots.

Unresolved questions:

- Who should approve or apply the Defender ASR exclusion for trusted binaries
  copied into the ProCon repo path?
- Does Docker Desktop need repair after the failed `docker-desktop` WSL package
  install attempt?
- Should Phase 6 push/open a PR to obtain a real GitHub Actions green check
  before Symphony pilots?
