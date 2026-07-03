# Test Matrix

This file maps product behavior to proof. It is intentionally honest about
proof debt: implemented product behavior without automated proof remains
`in_progress` until evidence exists.

## Status Values

| Status | Meaning |
| --- | --- |
| planned | Accepted as intended behavior, not implemented |
| in_progress | Implemented or partially implemented, but proof is missing or incomplete |
| implemented | Implemented and proof exists |
| changed | Contract changed after earlier implementation |
| retired | No longer part of the product contract |

## Matrix

| Story | Contract | Unit | Integration | E2E | Platform | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PROCON-CONTRACT-UPLOAD | Contract upload stores PDF/DOCX metadata and queues parsing | no | no | no | no | in_progress | `apps/api/src/routes/contracts.ts`; no automated proof |
| PROCON-AI-CHUNKING | Contract text is split into bounded chunks with overlap | yes | no | no | no | implemented | `pnpm --filter api test` |
| PROCON-AI-EXTRACTION | AI extraction returns milestones, obligations, penalties, payment triggers, key dates, equipment | no | no | no | no | in_progress | `apps/api/src/services/ai/*`; no automated proof |
| PROCON-VERSION-DIFF | Contract versions can be diffed and rendered side-by-side | no | no | no | no | in_progress | `apps/api/src/services/diff/*`, `apps/web/components/contracts/diff-viewer/*`; no automated proof |
| PROCON-SOURCE-VERIFY | AI-extracted items can link back to source text/PDF evidence | no | no | no | no | in_progress | `apps/web/components/contracts/source-panel.tsx`, `pdf-viewer.tsx`; no automated proof |
| PROCON-MILESTONE-REVIEW | Accepted AI milestones become operational milestones; rejected items require reason | no | no | no | no | in_progress | contract detail UI and `apps/api/src/routes/milestones.ts`; no automated proof |
| PROCON-APPROVAL-SLA | Pending approvals carry SLA deadlines and escalate when overdue | no | no | no | no | in_progress | `apps/api/src/services/approval.ts`, `apps/api/src/workers/sla-checker.ts`; no automated proof |
| PROCON-RAG-HEALTH | Contract Red/Amber/Green health reflects milestone delay and budget burn | yes | yes | no | no | implemented | `pnpm --filter api test` |
| PROCON-MULTI-ORG-ISOLATION | Owner, EPC contractor, and PMC visibility is scoped by auth/RLS/RBAC | no | no | no | no | in_progress | `apps/api/src/middleware/*`, `apps/api/src/services/rbac.ts`; no automated proof |
| PROCON-LEGAL-REVIEW | Clauses can be reviewed against company playbooks with severity and evidence | no | no | no | no | in_progress | `docs/company-playbook-procon-contract-review.md`, `apps/api/src/services/legal-intelligence.ts`; no automated proof |
| PROCON-COMPLIANCE-CHECK | Proposed actions receive proceed/proceed-with-conditions/requires-review/blocked verdicts | no | no | no | no | in_progress | `docs/company-policy-procon-compliance.md`, `apps/api/src/services/legal-intelligence.ts`; no automated proof |
| PROCON-MANAGER-QA | Manager questions produce answers with stored evidence references | no | no | no | no | in_progress | `docs/legal-intelligence-agent-design.md`, `ManagerQuestion`, `AgentAnswer`, `EvidenceReference`; no automated proof |
| PROCON-AUDIT-TRAIL | Approval, contract, milestone, cost, escalation, and legal actions are auditable | no | no | no | no | in_progress | `apps/api/src/services/audit.ts`, `apps/api/src/routes/audit-logs.ts`; no automated proof |

## Planned Product-Agent Rows

| Story | Product agent | Lane | Status | Evidence |
| --- | --- | --- | --- | --- |
| US-P01 | Contract Q&A agent | normal | planned | `docs/stories/epics/E01-product-agents/US-P01-contract-q-and-a-agent-first-slice.md` |
| US-P02 | Legal review agent | high-risk | planned | `docs/stories/epics/E01-product-agents/README.md` |
| US-P03 | Compliance decision agent | high-risk | planned | `docs/stories/epics/E01-product-agents/README.md` |
| US-P04 | Approval orchestration agent | high-risk | planned | `docs/stories/epics/E01-product-agents/README.md` |
| US-P05 | Contract intake agent | normal | planned | `docs/stories/epics/E01-product-agents/US-P05-contract-intake-agent-first-slice.md` |
| US-P06 | Milestone operations agent | normal | planned | `docs/stories/epics/E01-product-agents/README.md` |
| US-P07 | Audit narrative agent | normal | planned | `docs/stories/epics/E01-product-agents/README.md` |

## Evidence Rules

- Unit proof covers pure domain and application rules.
- Integration proof covers backend enforcement, data integrity, provider
  behavior, jobs, or service contracts.
- E2E proof covers user-visible browser flows.
- Platform proof covers only shell, deployment, mobile, desktop, or runtime
  behavior that cannot be proven in lower layers.
- A story can be implemented without every proof column if the story packet
  explains why.

## Proof Debt

Phase 4 introduced a runnable API test harness and a minimal CI workflow before
product-agent implementation starts. Remaining priority targets:

1. RBAC/multi-org isolation integration tests.
2. Legal intelligence evidence-reference tests.
3. Contract diff service tests.
