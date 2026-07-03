# Harness Phase 6 Symphony Adoption Report

## Scope

Phase 6 was started after Phase 5 planning artifacts were committed. This report
covers prerequisite verification, the local Symphony run policy decision, the D:
volume build, local Symphony configuration, and the first local pilot smokes.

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
- Refreshed the repo-local `scripts/bin/harness-cli.exe` from the D: build after
  the ProCon `scripts/bin` path was allowed locally.
- `harness-symphony doctor` now passes all checks:
  git, worktree, repo root, Harness DB, `harness-cli`, `HARNESS_DB_PATH`,
  operation log, changeset sync, `.gitignore`, Codex agent adapter, and PR
  adapter.
- Updated `.harness/symphony.yml` to call the Windows Codex command wrapper
  explicitly through `cmd /C C:\Users\ngocc\AppData\Roaming\npm\codex.cmd
  app-server`. This avoids Rust resolving the non-executable npm shim
  `C:\Users\ngocc\AppData\Roaming\npm\codex`, which failed with
  `Access is denied. (os error 5)`.
- Ran an isolated prepare-only pilot for `US-SYM-001`; Symphony created a
  worktree, copied Harness DB state, and wrote a run contract.
- Ran a tiny `--here --prepare-only` pilot through temporary story
  `US-SYM-TINY`; Symphony created a lightweight current-checkout run with an
  isolated copied Harness DB.
- Ran `harness-symphony sync`; it completed with `0 applied, 0 skipped, 0 total`.
- Ran `harness-cli db rebuild --from .harness\changesets` against a temp DB; it
  rebuilt successfully with `0 changeset(s), 0 operation(s)`.
- Probed WSL as an alternate Linux build path. Only the special `docker-desktop`
  distro exists; installing Alpine build packages failed and the distro could
  not launch `/bin/sh` afterward in this session, so it is not a safe Phase 6
  build path.

## Current Status

Phase 6B can now build and run `harness-symphony`, and `doctor` is green.
Prepare-only pilots succeeded for both isolated worktree and tiny `--here`
paths. The Windows Codex spawn issue is fixed by the explicit `codex.cmd`
configuration.

The first remaining blocker is prepared-run lifecycle control. This Symphony
build exposes `run --prepare-only`, but it does not expose a CLI command to
continue or cancel an already prepared run. Running the same story after
prepare-only tries to create a new run and fails on the active lock:

```text
error: active run already exists: run_1783097200265089700_24448_0.
Finish, cancel, or fail that run before starting another.
```

Both prepared runs were therefore recorded as `cancelled` in local Symphony
state after writing review artifacts. Backlog #8 now tracks adding
`runs continue <run_id>` and `runs cancel <run_id>`, or equivalent behavior.

The second remaining blocker appears after bypassing prepare-only and launching
`harness-symphony run US-SYM-001` directly. Run
`run_1783097864326898200_6240_0` started the Codex app-server successfully and
recorded 504 app-server events, including `turn/started`, command output, and
agent messages. It then failed after the configured timeout:

```text
error: codex app-server failed: timed out after 120 minute(s). Last app-server method: turn-state:notFound:019f28ea-6326-7bc0-8c8f-3fcd5213b9f2; events: 504; see C:\ProCon_Legal-AI-for-Project-Management\.harness\runs\run_1783097864326898200_6240_0\APP_SERVER_EVENTS.jsonl
```

The run did not produce the required
`.harness/runs/run_1783097864326898200_6240_0/RESULT.json` in the worktree, so
there was no changeset to promote, review, sync, or PR.

The plan explicitly says to stop at 6B and record a blocker instead of working
around missing or unusable Symphony prerequisites.

## Not Attempted

- Did not create a PR because PR creation requires a finished run.
- Did not run review/sync on a real changeset because neither prepare-only nor
  direct full execution produced a completed changeset.

## Resume Steps

1. Add or obtain a Symphony command path to continue or cancel prepared runs.
   Suggested upstream behavior: `runs continue <run_id>` and
   `runs cancel <run_id>`, or make `run <story_id>` continue a matching prepared
   run.
2. Investigate the Codex app-server adapter timeout where Symphony polls a
   `turn_id` that is later reported as not found.
3. Re-run an isolated normal story from prepare through full execution.
4. When a run completes with a changeset, run PR creation/retry, human review,
   sync, and rebuild against that real changeset.
5. Keep `single_active_run: true` until those pilots are clean.

Unresolved questions:

- Should the missing prepared-run continue/cancel commands be implemented
  upstream in `repository-harness`, or should Phase 6 use a different pilot
  sequence that does not rely on prepare-only?
- Does the Symphony Codex adapter need to treat agent message completion,
  command execution completion, or app-server disconnect differently instead of
  relying on `thread/turns/list` for the active turn id?
- Does Docker Desktop need repair after the failed `docker-desktop` WSL package
  install attempt?
- Should Phase 6 push/open a PR to obtain a real GitHub Actions green check
  before Symphony pilots?
