# US-001 Introduce Vitest To Apps API

## Status

implemented

## Lane

normal

## Product Contract

API service logic can carry executable unit proofs without requiring a database,
Redis, external storage, or LLM provider. The first proof covers contract text
chunking behavior used by the AI extraction pipeline.

## Relevant Product Docs

- `README.md`
- `docs/product/README.md`
- `docs/ARCHITECTURE.md`
- `docs/TEST_MATRIX.md`

## Acceptance Criteria

- The API workspace exposes a package-level test command.
- The existing AI chunking check runs through Vitest instead of a custom
  process-exit script.
- The Harness durable story record for `US-001` points to the runnable proof.

## Design Notes

- Commands: `pnpm --filter api test`.
- Queries: none.
- API: none.
- Tables: none.
- Domain rules: chunking remains bounded at approximately 4000 tokens with
  200-token overlap.
- UI surfaces: none.

## Validation

When updating durable proof status, use numeric booleans:
`scripts/bin/harness-cli story update --id <id> --unit 1 --integration 1 --e2e 0 --platform 0`.

| Layer | Expected proof |
| --- | --- |
| Unit | `pnpm --filter api test` |
| Integration | Not in scope |
| E2E | Not in scope |
| Platform | Not in scope |
| Release | `NODE_OPTIONS=--max-old-space-size=8192 pnpm exec turbo lint --concurrency=1` |

## Harness Delta

The API unit-test capability becomes locally equipped through Vitest. The first
unit proof upgrades `PROCON-AI-CHUNKING` from a manual script reference to a
package test command.

## Evidence

- `pnpm --filter api test`: passed, 1 test file and 7 tests.
- `NODE_OPTIONS=--max-old-space-size=8192 pnpm exec turbo lint --concurrency=1`:
  passed with existing web lint warnings.
- `scripts/bin/harness-cli.exe story verify US-001`: passed.
- `scripts/bin/harness-cli.exe story verify PROCON-AI-CHUNKING`: passed.
