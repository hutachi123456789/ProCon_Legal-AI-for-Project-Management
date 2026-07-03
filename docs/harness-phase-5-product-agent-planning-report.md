# Harness Phase 5 Product-Agent Planning Report

## Scope

Phase 5 converted the seven candidate ProCon product agents into Harness-native
planning artifacts. No runtime product-agent implementation was performed.

## Changes

- Added `docs/stories/epics/E01-product-agents/README.md`.
- Added full story packet for `US-P01` Contract Q&A agent first slice.
- Added full story packet for `US-P05` Contract intake agent first slice.
- Added static planned product-agent rows to `docs/TEST_MATRIX.md`.
- Updated durable Harness rows for all seven product agents:
  - `US-P01` Contract Q&A agent, normal lane.
  - `US-P02` Legal review agent, high-risk lane.
  - `US-P03` Compliance decision agent, high-risk lane.
  - `US-P04` Approval orchestration agent, high-risk lane.
  - `US-P05` Contract intake agent, normal lane.
  - `US-P06` Milestone operations agent, normal lane.
  - `US-P07` Audit narrative agent, normal lane.

## Proof

| Command | Result |
| --- | --- |
| `pnpm --filter api test` | passed, 2 files and 17 tests |
| `NODE_OPTIONS=--max-old-space-size=8192 turbo lint --concurrency=1` | passed with existing web warnings |
| `git diff --check` | passed |
| `scripts/bin/harness-cli.exe query matrix` | product-agent rows present |

## Notes

High-risk product agents are intentionally planned, not implemented. They should
wait for `US-004` RBAC multi-org proof and story-specific evidence/audit tests.

Unresolved questions:

- Which runtime agent framework, if any, should be adopted after deterministic
  service and RBAC proof exists?
- Should product-agent run traces be stored as audit records or in a separate
  schema linked to audit/evidence records?