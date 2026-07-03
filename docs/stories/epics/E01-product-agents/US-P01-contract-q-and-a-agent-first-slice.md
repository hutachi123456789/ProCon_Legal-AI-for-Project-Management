# US-P01 Contract Q&A Agent First Slice

## Status

planned

## Lane

normal

## Product Contract

A project manager can ask a contract question and receive a concise answer that
is scoped to authorized ProCon records and backed by stored evidence references.
The first slice is read-only and may use deterministic answer composition until
retrieval, authorization, evidence, and audit proof are strong enough for LLM
composition.

## Relevant Product Docs

- `docs/product/README.md`
- `docs/legal-intelligence-agent-design.md`
- `docs/fable-agentic-handoff.md`
- `docs/decisions/0010-two-agent-layers.md`
- `docs/decisions/0011-product-agent-guardrails.md`

## Acceptance Criteria

- Reads only records the requester is allowed to access.
- Retrieves relevant contract, clause, finding, compliance, approval, milestone,
  cost, playbook, policy, and audit evidence where available.
- Stores `ManagerQuestion`, `AgentAnswer`, and `EvidenceReference` records.
- Writes an audit record for the question and answer.
- Returns citations or evidence IDs in the API response.
- Does not approve, reject, waive, escalate, or commit any legal/compliance
  action.

## Design Notes

- Commands: `pnpm --filter api test`.
- Queries: `ManagerQuestion`, `AgentAnswer`, `EvidenceReference`, `AuditLog`,
  contract-scoped legal intelligence records.
- API: start from `POST /api/v1/legal/manager-questions` and keep response DTOs
  aligned with `packages/shared/types/legal-intelligence.types.ts`.
- Tables: reuse existing manager question, answer, evidence, and audit models;
  avoid new schema until the first slice proves a missing field.
- Domain rules: answers are advisory and evidence-backed; humans approve
  commitments.
- UI surfaces: legal page or contract detail Q&A panel after API proof exists.

## Validation

When updating durable proof status, use numeric booleans:
`scripts/bin/harness-cli story update --id <id> --unit 1 --integration 1 --e2e 0 --platform 0`.

| Layer | Expected proof |
| --- | --- |
| Unit | answer composition and evidence selection cases |
| Integration | API test proving authorization scope, stored answer, evidence refs, and audit log |
| E2E | manager asks a question and sees cited answer |
| Platform | not required for first slice |
| Release | `pnpm --filter api test`; serial Turbo lint/typecheck |

## Harness Delta

This story should not begin until `US-004` RBAC/multi-org proof is either
implemented or explicitly scoped out by a high-risk decision. Any missing
EvidenceReference test helpers should become Harness backlog items.

## Evidence

Planning artifact only. No implementation proof yet.

## Unresolved Questions

- Should first-slice answers stay deterministic, or may they call an LLM after
  retrieval proof exists?
- Which UI surface should expose Q&A first: contract detail or legal page?