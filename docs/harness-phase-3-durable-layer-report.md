# Harness Phase 3 Durable Layer Report

Date: 2026-07-03

## Commands Run

```powershell
.\scripts\bin\harness-cli.exe init
.\scripts\bin\harness-cli.exe import brownfield
.\scripts\bin\harness-cli.exe intake ...
.\scripts\bin\harness-cli.exe story add ...
.\scripts\bin\harness-cli.exe backlog add ...
.\scripts\bin\harness-cli.exe tool register ...
.\scripts\bin\harness-cli.exe tool check
.\scripts\bin\harness-cli.exe query matrix
.\scripts\bin\harness-cli.exe query tools
.\scripts\bin\harness-cli.exe audit
.\scripts\bin\harness-cli.exe query stats
```

## Durable State

- `harness.db` was created locally and is ignored by `.gitignore`.
- Brownfield import succeeded.
- Imported or updated from Markdown:
  - 13 stories from `docs/TEST_MATRIX.md`.
  - 11 decisions from `docs/decisions/`.
  - 0 backlog items from Markdown.
- Added durable rows:
  - 4 intakes for Phases 0-3.
  - 9 planned stories for Phases 4-6.
  - 4 backlog items for known proof/process debt.
  - 5 registered tools.

## Tool Registry

| Tool | Capability | Status |
| --- | --- | --- |
| `pnpm-lint` | type-check | present |
| `prisma-migrate-status` | schema-drift-check | present |
| `docker-compose-up` | local-infra | present |
| `vitest` | unit-test | missing |
| `playwright` | e2e-test | missing |

`vitest` and `playwright` are intentionally registered as missing so the
degrade ladder is visible before Phase 4 adds test infrastructure.

## Audit

`harness-cli audit` completed. Initial entropy score:

```text
Entropy score: 100/100 (lower is better)
```

Main causes:

- 21 planned/in-progress stories have no traces yet.
- 9 planned Phase 4-6 stories have verify commands but no proof yet.
- `vitest` and `playwright` are registered but missing.

This is expected at the Phase 3 baseline. Phase 4 should lower the score by
adding executable proof and updating story evidence.

## Git Hygiene

Confirmed ignored local artifacts:

```text
!! .understand-anything/
!! harness.db
```

Do not commit `harness.db`, `harness.db-wal`, `harness.db-shm`, or
`scripts/bin/harness-cli.exe`.
