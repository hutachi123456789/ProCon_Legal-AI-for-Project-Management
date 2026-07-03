# US-P05 Contract Intake Agent First Slice

## Status

planned

## Lane

normal

## Product Contract

After a contract PDF or DOCX is uploaded, ProCon can run bounded pre-extraction
quality checks that decide whether the file is ready for parsing or needs human
correction. The first slice does not perform legal review, compliance decisions,
or irreversible contract actions.

## Relevant Product Docs

- `README.md`
- `docs/product/README.md`
- `docs/fable-agentic-handoff.md`
- `docs/ARCHITECTURE.md`
- `docs/decisions/0011-product-agent-guardrails.md`

## Acceptance Criteria

- Checks file type, size, text extractability, OCR need, duplicate version risk,
  and required upload metadata.
- Records a machine-readable intake result before extraction starts.
- Routes ready files to the existing parser queue.
- Routes failed or uncertain files to human correction with actionable reasons.
- Does not modify contract obligations, milestones, legal findings, compliance
  verdicts, approvals, or audit narratives.

## Design Notes

- Commands: `pnpm --filter api test`.
- Queries: contract, contract version, upload metadata, parser job status.
- API: start near `apps/api/src/routes/contracts.ts` upload and parse trigger
  paths; keep route behavior backward-compatible.
- Tables: prefer existing contract/version status fields first; add schema only
  if intake result cannot be represented safely.
- Domain rules: intake checks are readiness gates, not legal judgments.
- UI surfaces: contract upload feedback and review queue messaging after API
  proof exists.

## Validation

When updating durable proof status, use numeric booleans:
`scripts/bin/harness-cli story update --id <id> --unit 1 --integration 1 --e2e 0 --platform 0`.

| Layer | Expected proof |
| --- | --- |
| Unit | quality-rule cases for ready, needs OCR, duplicate, missing metadata |
| Integration | upload/parse path queues only ready files and returns correction reasons for blocked files |
| E2E | upload flow displays readiness or correction state |
| Platform | storage and worker smoke only when file fixtures exist |
| Release | `pnpm --filter api test`; serial Turbo lint/typecheck |

## Harness Delta

If implementation needs schema changes, reclassify to high-risk and create a
decision record before migrations. If file fixtures are missing, add a backlog
item for sanitized PDF/DOCX test fixtures.

## Evidence

Planning artifact only. No implementation proof yet.

## Unresolved Questions

- Can intake results reuse existing extraction status, or is a separate status
  required?
- Which sanitized PDF/DOCX fixtures should become canonical test inputs?