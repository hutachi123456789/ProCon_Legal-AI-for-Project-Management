# 0008 Adopt Repository Harness For ProCon

Date: 2026-07-03

## Status

Accepted

## Context

ProCon is a working legal/contract intelligence product with high-risk surfaces:
multi-org isolation, approval workflows, legal/compliance verdicts, audit logs,
and evidence references. The repo had human-oriented setup docs but no durable
agent intake, story, decision, proof, or trace process.

The upstream installer already created generic Harness decisions `0001` through
`0007`, so ProCon-local adoption decisions start at `0008`.

## Decision

Adopt repository-harness as the development-time operating system for coding
agents in this repo. Use merge mode only. Keep ProCon product docs intact and
reference them from harness docs rather than replacing them.

The installed Harness governs development work. It is not the runtime framework
for ProCon product agents.

## Alternatives Considered

1. Do not adopt Harness. Lower process overhead, but leaves legal/compliance
   work without durable intake, proof, or decision history.
2. Use installer override mode. Faster reset, but unsafe because ProCon already
   has real product docs under `docs/`.
3. Docs-only install without CLI. Safe fallback if binary execution fails, but
   loses structured queries, audit, and proof matrix commands.

## Consequences

Positive:

- Future agents have a stable entrypoint and risk-lane process.
- Proof debt is visible in `docs/TEST_MATRIX.md`.
- High-risk legal, auth, RBAC, evidence, and migration work has explicit gates.

Tradeoffs:

- More docs must stay current.
- Phase 3 is still required before durable CLI records are queryable.
- The Windows PowerShell installer lacks Claude shim support, so the root
  `CLAUDE.md` shim was added manually from the Bash installer block.

## Follow-Up

- Phase 3: initialize `harness.db` and import/backfill records.
- Phase 4: add real test infrastructure before product-agent implementation.
