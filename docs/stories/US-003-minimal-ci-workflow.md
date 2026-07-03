# US-003 Minimal CI Workflow

## Status

implemented

## Lane

normal

## Product Contract

Pull requests and pushes to the primary branch run the same core verification
commands that local Harness stories use: dependency install, monorepo
lint/typecheck, and API unit/service tests.

## Relevant Product Docs

- `README.md`
- `docs/HARNESS.md`
- `docs/TOOL_REGISTRY.md`
- `docs/TEST_MATRIX.md`

## Acceptance Criteria

- A GitHub Actions workflow exists at `.github/workflows/ci.yml`.
- CI installs dependencies with pnpm and the checked-in lockfile.
- CI runs the monorepo lint/typecheck gate.
- CI runs `pnpm --filter api test`.
- Durable story evidence records local validation and the pending remote CI run.

## Design Notes

- Commands: `pnpm install --frozen-lockfile`, `pnpm exec turbo lint --concurrency=1`, `pnpm --filter api test`.
- Queries: none.
- API: none.
- Tables: none.
- Domain rules: none.
- UI surfaces: none.

## Validation

When updating durable proof status, use numeric booleans:
`scripts/bin/harness-cli story update --id <id> --unit 1 --integration 1 --e2e 0 --platform 0`.

| Layer | Expected proof |
| --- | --- |
| Unit | `pnpm --filter api test` |
| Integration | CI command chain runs local lint/typecheck and tests |
| E2E | Not in scope |
| Platform | GitHub Actions run after push or PR |
| Release | Workflow file reviewed plus local commands pass |

## Harness Delta

The verification path becomes enforceable by repository automation instead of
living only in local Harness records.

## Evidence

- `pnpm install --frozen-lockfile`: passed locally.
- `NODE_OPTIONS=--max-old-space-size=8192 turbo lint --concurrency=1`:
  passed locally with existing web warnings.
- `pnpm --filter api test`: passed locally, 2 files and 17 tests.
- `scripts/bin/harness-cli.exe story verify US-003`: passed using the API test proof.
- Remote GitHub Actions run: pending until this branch is pushed or opened as a PR.

## Unresolved Questions

- Actual GitHub Actions green status requires pushing this branch or opening a
  PR; no remote CI run has been observed locally yet.