# US-002 First Deterministic Service Proof

## Status

implemented

## Lane

normal

## Product Contract

Contract Red/Amber/Green health and lifecycle status rules have executable
proof around milestone timing, budget burn, and manual status preservation.

## Relevant Product Docs

- `README.md`
- `docs/product/README.md`
- `docs/ARCHITECTURE.md`
- `docs/TEST_MATRIX.md`

## Acceptance Criteria

- A deterministic API service proof runs through `pnpm --filter api test`.
- RAG health covers green, amber, and red outcomes.
- Contract lifecycle status preserves manual decisions and escalates only when
  rules require it.
- Durable story and product matrix rows point to the runnable proof.

## Design Notes

- Commands: `pnpm --filter api test`.
- Queries: none.
- API: none.
- Tables: none.
- Domain rules: overdue active milestones or spend above 100 percent are red;
  spend above 80 percent or milestones due within three days are amber; manual
  disputed/complete/at_risk status is preserved unless completion rules apply.
- UI surfaces: dashboard RAG status consumers benefit from this proof, but no
  UI changes are in scope.

## Validation

When updating durable proof status, use numeric booleans:
`scripts/bin/harness-cli story update --id <id> --unit 1 --integration 1 --e2e 0 --platform 0`.

| Layer | Expected proof |
| --- | --- |
| Unit | `pnpm --filter api test` |
| Integration | Service-contract proof for `rag-computer.ts` inside the API package |
| E2E | Not in scope |
| Platform | Not in scope |
| Release | `NODE_OPTIONS=--max-old-space-size=8192 pnpm exec turbo lint --concurrency=1` |

## Harness Delta

`PROCON-RAG-HEALTH` moves from proof debt to executable API service evidence.

## Evidence

- `pnpm --filter api test`: passed, 2 files and 17 tests.
- `NODE_OPTIONS=--max-old-space-size=8192 turbo lint --concurrency=1`:
  passed with existing web warnings.
- `scripts/bin/harness-cli.exe story verify US-002`: passed.
- `scripts/bin/harness-cli.exe story verify PROCON-RAG-HEALTH`: passed.
