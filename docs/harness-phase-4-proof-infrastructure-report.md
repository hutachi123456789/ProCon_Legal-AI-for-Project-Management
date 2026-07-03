# Harness Phase 4 Proof Infrastructure Report

## Scope

Phase 4 introduced runnable API proof infrastructure before product-agent
implementation.

## Changes

- Added Vitest to `apps/api`.
- Added `pnpm --filter api test` with single-worker execution for stable
  Windows/Harness runs.
- Converted the AI chunker proof from a custom process-exit script to Vitest.
- Added story packet `docs/stories/US-001-introduce-vitest-to-api.md`.
- Added deterministic RAG/status service proof for `rag-computer.ts`.
- Added story packet `docs/stories/US-002-first-deterministic-service-proof.md`.
- Updated the static and durable test matrix evidence for
  `PROCON-AI-CHUNKING` and `PROCON-RAG-HEALTH`.
- Registered the workspace-local Vitest binary as the `unit-test` tool.

## Proof

| Command | Result |
| --- | --- |
| `pnpm --filter api test` | passed, 2 files and 17 tests |
| `NODE_OPTIONS=--max-old-space-size=8192 turbo lint --concurrency=1` | passed with existing web warnings |
| `scripts/bin/harness-cli.exe tool check --name vitest` | present |
| `scripts/bin/harness-cli.exe story verify US-001` | passed |
| `scripts/bin/harness-cli.exe story verify PROCON-AI-CHUNKING` | passed |
| `scripts/bin/harness-cli.exe story verify US-002` | passed |
| `scripts/bin/harness-cli.exe story verify PROCON-RAG-HEALTH` | passed |

## Notes

The first `pnpm --filter api add -D vitest` attempt failed from Node heap
exhaustion. Rerunning with `NODE_OPTIONS=--max-old-space-size=8192` succeeded,
matching the existing Windows workaround used for Turbo lint.

Parallel `story verify` runs also pressured the Vitest worker pool. The API
test script now uses `--maxWorkers=1 --no-file-parallelism` so the same package
command is reliable when Harness invokes it.

Unresolved questions: none.