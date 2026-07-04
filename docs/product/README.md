# ProCon Product Contract

This folder is the harness-facing index for product truth. It does not replace
the existing ProCon documents; it points agents to the authoritative sources and
the code paths that implement each surface.

## Detailed Product Docs

- `architecture.md` - current runtime, data, AI, security, worker, and evidence
  architecture.
- `features.md` - feature catalog with product purpose, users, status, and
  implementation surfaces.
- `use-cases.md` - actor/use-case catalog for project, contract, legal,
  compliance, approval, audit, admin, and worker workflows.

## Source Hierarchy

1. `README.md` - product summary, features, stack, setup, core schema, roles.
2. `docs/TAR_Implementation_Guide.md` - broad implementation guide and domain
   detail for TAR contract management.
3. `docs/legal-intelligence-agent-design.md` - legal intelligence modules,
   evidence contract, and manager Q&A flow.
4. `docs/fable-agentic-handoff.md` - product-agent insertion points and
   guardrails.
5. `docs/company-playbook-procon-contract-review.md` - review severity and
   clause fallback positions.
6. `docs/company-policy-procon-compliance.md` - compliance verdict and approval
   policy rules.
7. `docs/deployment-guide.md` - production shape, required services, env vars,
   migrations, and smoke tests.

If these sources disagree, stop and create or update a decision record before
changing behavior.

## Product Surfaces

| Surface | Product sources | Code paths |
| --- | --- | --- |
| Contract upload and parsing | `README.md`, `TAR_Implementation_Guide.md` | `apps/web/app/(dashboard)/workspace/[projectId]/contracts`, `apps/api/src/routes/contracts.ts`, `apps/api/src/workers/contract-parser.worker.ts`, `apps/api/src/services/ai/*` |
| Contract version diff | `README.md` | `apps/web/components/contracts/diff-viewer/*`, `apps/api/src/services/diff/*`, `apps/api/src/routes/contracts.ts` |
| Source verification | `README.md`, legal design | `apps/web/components/contracts/source-panel.tsx`, `apps/web/components/contracts/pdf-viewer.tsx`, `apps/api/src/routes/contracts.ts` |
| Milestones | `README.md` | `apps/api/src/routes/milestones.ts`, `apps/api/prisma/schema.prisma`, `packages/shared/types/milestone.types.ts` |
| Approvals and SLA | `README.md`, policy doc | `apps/api/src/routes/approvals.ts`, `apps/api/src/services/approval.ts`, `apps/api/src/workers/sla-checker.ts` |
| Dashboard and RAG health | `README.md` | `apps/web/app/(dashboard)/workspace/page.tsx`, `apps/api/src/services/rag-computer.ts`, `apps/api/src/workers/rag-updater.ts` |
| Legal review | legal design, playbook | `apps/web/app/(dashboard)/legal/page.tsx`, `apps/api/src/routes/legal-intelligence.ts`, `apps/api/src/services/legal-intelligence.ts` |
| Compliance checks | legal design, policy doc | `apps/api/src/services/legal-intelligence.ts`, `apps/api/prisma/schema.prisma` |
| Manager Q&A | legal design, fable handoff | `apps/api/src/services/legal-intelligence.ts`, `ManagerQuestion`, `AgentAnswer`, `EvidenceReference` |
| Audit trail | README, legal design | `apps/api/src/services/audit.ts`, `apps/api/src/routes/audit-logs.ts`, `AuditLog`, `EvidenceReference` |

## Non-Negotiable Product Rules

- Owner, EPC contractor, and PMC organizations must remain isolated by auth,
  RLS, and RBAC checks.
- Humans approve legal, compliance, and contractual commitments.
- AI outputs that influence legal or management decisions must keep citations
  or evidence references.
- RAG means Red/Amber/Green contract health unless a document explicitly says
  retrieval-augmented generation.
- Long-running AI work belongs in workers or queued jobs, not in browser-only
  side effects.

## Candidate Product Agents

The seven candidate product agents are:

1. Contract intake agent.
2. Legal review agent.
3. Compliance decision agent.
4. Milestone operations agent.
5. Approval orchestration agent.
6. Contract Q&A agent.
7. Audit narrative agent.

Build them through story packets and high-risk validation when they touch
security, legal/compliance verdicts, approval commitments, evidence references,
or schema changes.
