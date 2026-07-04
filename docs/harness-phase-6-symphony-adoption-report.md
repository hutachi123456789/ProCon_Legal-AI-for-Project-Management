# Harness Phase 6 Symphony Adoption Report

## Scope

Phase 6 was started after Phase 5 planning artifacts were committed. This report
covers prerequisite verification, the local Symphony run policy decision, the D:
volume build, local Symphony configuration, and the first completed local pilot.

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
- Patched the local D: `repository-harness` checkout to add
  `harness-symphony runs continue <run_id>` and
  `harness-symphony runs cancel <run_id>`.
- Patched the Codex adapter prompt to point Windows runs at
  `scripts/bin/harness-cli.exe` when that binary exists.
- Kept `turn-state:notFound:<turn_id>` observations nonfatal for live Codex
  app-server runs; the adapter now continues to wait for completion instead of
  failing a run that is still producing artifacts.
- Ran `cargo fmt`, focused `harness-symphony` tests, and `cargo build -p
  harness-symphony -p harness-cli` from the D: checkout.
- Attempted the full `cargo test -p harness-symphony` suite. The local Windows
  checkout still has unrelated failures from CRLF-sensitive expectations and
  dirty-checkout assumptions; the focused lifecycle/adapter tests and builds
  passed.
- Verified first-class cancel with prepared run
  `run_1783124104825639100_33676_0`; `runs cancel` marked it `cancelled` and
  released the active lock without manual SQLite edits.
- Completed isolated normal run `run_1783127057498639600_13196_0` for
  `US-SYM-001` via `runs continue`.
- The completed run wrote `.harness/runs/run_1783127057498639600_13196_0/`
  artifacts, updated Harness evidence in its worktree DB, and produced a
  reviewable changeset.
- `harness-cli story verify US-SYM-001` passed inside the completed worktree:
  `pnpm --filter api test` ran 2 test files and 17 tests successfully.
- `harness-symphony doctor` passed after the completed pilot.
- `harness-symphony pr create run_1783127057498639600_13196_0 --dry-run`
  produced the expected title, summary body path, and changeset artifact path.

## Current Status

Phase 6B can now build and run `harness-symphony`, `doctor` is green, and the
normal isolated worktree path has completed once end to end. Prepared-run
lifecycle control is available in the local D: checkout through `runs continue`
and `runs cancel`; the prior manual `.symphony/state.db` lock-release workaround
is no longer needed.

The prior Codex app-server timeout/turn-state issue is resolved for the pilot
path. Run `run_1783127057498639600_13196_0` observed real app-server activity,
wrote the required artifacts, closed with `Outcome: completed`, and promoted
the result summary back to the main checkout.

The run's semantic Harness changeset remains in the isolated worktree branch
until PR review:

```text
C:\ProCon_Legal-AI-for-Project-Management\.symphony\worktrees\run_1783127057498639600_13196_0\.harness\changesets\run_1783127057498639600_13196_0.changeset.jsonl
```

The main checkout intentionally has only the promoted run result artifacts until
that branch is reviewed, merged, and synced.

## Not Attempted

- Did not create a live GitHub PR or push the Symphony worktree branch; only the
  PR dry-run path was exercised.
- Did not merge/sync the isolated run changeset into the main Harness DB because
  that belongs after human review of the run branch.
- Did not repair Docker Desktop in this pass; D: cargo builds were sufficient
  for Symphony.

## Resume Steps

1. Review and commit or upstream the local D: `repository-harness` changes:
   `runs continue`, `runs cancel`, Windows `harness-cli.exe` prompt selection,
   and nonfatal live `turn-state:notFound` observations.
2. Decide whether to push/create the PR for
   `symphony/run_1783127057498639600_13196_0`.
3. After human review, merge the run branch and run `harness-symphony sync`
   against the committed changeset.
4. Run another normal story pilot after sync to confirm repeatability.
5. Keep `single_active_run: true` until repeated pilots are clean.

Unresolved questions:

- Should the local D: `repository-harness` changes be submitted upstream before
  more ProCon Symphony pilots?
- Should Docker Desktop still be repaired, or is the D: cargo path the accepted
  Windows build path for this project?
- Should Phase 6 push/open the completed Symphony run PR now, or keep the first
  successful run local until one more repeatability pilot passes?
