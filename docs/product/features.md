# ProCon Feature Catalog

This document describes the user-facing and workflow features of ProCon. It
uses the current code, product contract, legal design, company playbook, policy
document, deployment guide, and Harness proof matrix as sources.

Status labels in this document mean:

- Implemented: product surface exists in current code.
- Implemented, proof gap: product surface exists, but Harness matrix indicates
  limited or missing automated proof.
- Designed: product intent exists in docs, but should be implemented through a
  story packet before production behavior changes.

## Feature Map

| Feature | Primary users | Status | Main surfaces |
| --- | --- | --- | --- |
| Project workspace | Project managers, PMO, admins | Implemented, proof gap | Workspace UI, project routes, `Project` model |
| Command dashboard and RAG health | Managers, PMO | Implemented, proof gap | Dashboard UI, `rag-computer`, RAG updater |
| Contract register | Contract managers, procurement | Implemented, proof gap | Contract list/detail UI, contract routes |
| Contract upload | Contract managers, procurement | Implemented, proof gap | Upload UI, storage service, contract routes |
| AI contract extraction | Contract managers, legal, PMO | Implemented, proof gap | Parser worker, AI services, extraction review |
| Extraction confirmation | Contract managers, PMO | Implemented, proof gap | Contract detail UI, confirm extraction API |
| Source verification | Legal, contract managers, managers | Implemented, proof gap | Source panel, PDF viewer, source routes |
| Contract versioning | Contract managers, legal | Implemented, proof gap | Version upload/list/revert APIs, detail UI |
| Version diff | Legal, contract managers | Implemented, proof gap | Diff viewer, diff service |
| Milestone tracker | Project managers, contractors, PMO | Implemented, proof gap | Milestone routes, shared milestone DTOs |
| Approval workflow | Approvers, managers, PMO | Implemented, proof gap | Approval routes, approval service, SLA checker |
| Cost tracking | PMO, procurement, managers | Implemented, proof gap | Cost routes, `CostEntry` model |
| Legal contract review | Legal, contract managers | Implemented, proof gap | Legal workspace, playbook, findings |
| Compliance checks | Compliance, legal, managers | Implemented, proof gap | Policy docs, compliance service, checks |
| Manager Q&A | Managers, legal, PMO | Implemented, proof gap | Legal service, `ManagerQuestion`, `AgentAnswer` |
| Audit trail | Admins, legal, PMO | Implemented, proof gap | Audit routes, audit service, `AuditLog` |
| Multi-organization isolation | All tenants | Implemented, proof gap | Auth/RLS middleware, org-scoped schema |
| Admin management | Admins | Implemented, proof gap | Admin UI, user/org/project APIs |
| Product agents | Product/engineering operators | Designed | Fable handoff, future story packets |

## Project Workspace

Purpose:

ProCon organizes all contract activity inside projects. A project represents a
job, contract package, or turnaround scope with dates, budget, status, currency,
and Red/Amber/Green health.

Capabilities:

- Create, list, update, and delete projects.
- View project-level dashboard data.
- View project schedule/Gantt data.
- Scope contracts, milestones, costs, approvals, and audit records to a project.
- Preserve organization ownership for tenant isolation.

Main implementation:

- Web: `apps/web/app/(dashboard)/workspace`.
- API: `apps/api/src/routes/projects.ts`.
- Data: `Project`, `Contract`, `Milestone`, `CostEntry`, `AuditLog`.

## Command Dashboard And RAG Health

Purpose:

Managers need a compact operational view of contract health. In ProCon, RAG
means Red/Amber/Green status, not retrieval-augmented generation.

Capabilities:

- Show project/contract health status.
- Surface overdue milestones, pending approvals, budget pressure, and risk
  signals.
- Recompute health after operational changes.
- Support PMO and manager triage.

Main implementation:

- Service: `apps/api/src/services/rag-computer.ts`.
- Worker: `apps/api/src/workers/rag-updater.ts`.
- API: project dashboard routes.
- Data: `Project.ragStatus`, `Contract.ragStatus`.

## Contract Register

Purpose:

The contract register is the system of record for uploaded and manually created
contracts tied to projects.

Capabilities:

- List contracts inside a project.
- List contracts across accessible projects.
- View contract detail.
- Create contract records.
- Update metadata such as value, type, department, status, spending type, and
  dates.
- Delete contracts when allowed.

Main implementation:

- Web: project contract pages.
- API: `apps/api/src/routes/contracts.ts`.
- Data: `Contract`, `ContractVersion`.

## Contract Upload

Purpose:

Users upload source contract files so ProCon can parse, extract, verify, and
preserve the contract package.

Capabilities:

- Upload PDF/DOCX contract files.
- Store file object keys and metadata.
- Create initial contract version records.
- Download contract files through guarded API routes.
- Keep uploaded files linked to contract/version identity.

Main implementation:

- Web: contract upload flows.
- API: contract upload routes and file download routes.
- Service: `apps/api/src/services/storage.ts`.
- Data: `ContractVersion.fileKey`, file metadata fields.

## AI Contract Extraction

Purpose:

AI extraction reduces manual contract review by finding obligations, milestones,
penalty clauses, payment triggers, dates, and equipment lists.

Capabilities:

- Queue parsing after upload.
- Extract text from source documents.
- Chunk long text for AI-safe processing.
- Run provider-backed extraction against structured schemas.
- Persist extraction status: pending, processing, review, confirmed, or failed.
- Persist extraction results for human review.

Main implementation:

- Worker: `apps/api/src/workers/contract-parser.worker.ts`.
- AI services: `apps/api/src/services/ai/*`.
- Shared types: `packages/shared/types/ai.types.ts`.
- Data: `ContractVersion.extractionStatus`, parsed extraction fields.

## Extraction Confirmation

Purpose:

AI output becomes operational data only after human review. This keeps the
system from silently turning model output into contractual commitments.

Capabilities:

- Display extracted milestones and obligation data.
- Allow users to confirm extraction.
- Convert confirmed extraction results into durable milestones and records.
- Preserve confidence/source metadata where available.

Main implementation:

- API: contract extraction and confirm extraction routes.
- Data: `Milestone.source`, `Milestone.confidence`, `Milestone.sourceLocation`.
- Audit: confirmation actions should be auditable.

## Source Verification

Purpose:

Users must be able to inspect source evidence behind contract, legal,
compliance, and management outputs.

Capabilities:

- Retrieve source text for a contract/version.
- Locate clauses in extracted text.
- Open the original PDF/DOCX-derived view when available.
- Display source snippets and locations in legal findings and answers.
- Preserve evidence references across AI outputs.

Main implementation:

- Web: `source-panel.tsx`, `pdf-viewer.tsx`.
- API: contract source text and clause location routes.
- Data: `EvidenceReference`, `ContractClauseExtraction`.

## Contract Versioning

Purpose:

Contracts change during negotiation and execution. ProCon stores versions so
users can compare, revert current-version pointers, and explain what changed.

Capabilities:

- Upload new contract versions.
- List versions for a contract.
- Download version files.
- Revert/set current version.
- Preserve extracted text and parse state per version.

Main implementation:

- API: version upload/list/file/revert routes.
- Data: `ContractVersion`, `Contract.currentVersionId`.

## Version Diff

Purpose:

Version diff helps legal and contract managers understand changed clauses,
commercial changes, and possible milestone/approval impact.

Capabilities:

- Compare two contract versions.
- Generate textual change summaries.
- Display old/new changed sections.
- Support review of risky changes before adoption.

Main implementation:

- Web: `apps/web/components/contracts/diff-viewer/*`.
- Service: `apps/api/src/services/diff/*`.
- API: contract diff route.

## Milestone Tracker

Purpose:

Milestones are the operational bridge between contract language and project
execution.

Capabilities:

- Create milestones manually or from confirmed AI extraction.
- Track type: completion, payment trigger, inspection, handover, penalty
  threshold.
- Track status: not started, in progress, complete, overdue, waived.
- Mark milestones complete or overdue.
- Link milestones to contracts, projects, values, source locations, and
  approval requirements.

Main implementation:

- API: `apps/api/src/routes/milestones.ts`.
- Shared types: `packages/shared/types/milestone.types.ts`.
- Data: `Milestone`.

## Approval Workflow

Purpose:

ProCon keeps approval decisions explicit and auditable for milestone
completion, cost changes, and other controlled actions.

Capabilities:

- Create approval requests.
- Resolve approvers.
- Show pending approvals.
- Show approval history.
- Approve or reject requests.
- Escalate overdue requests.
- Run scheduled SLA checks.

Main implementation:

- API: `apps/api/src/routes/approvals.ts`.
- Service: `apps/api/src/services/approval.ts`.
- Worker: `apps/api/src/workers/sla-checker.ts`.
- Data: `ApprovalRequest`.

## Cost Tracking

Purpose:

Costs connect contract execution to budget health.

Capabilities:

- Create project/contract cost entries.
- Categorize labor, material, equipment, subcontract, and other costs.
- Approve cost entries when needed.
- Summarize project cost.
- Feed RAG health and management dashboards.

Main implementation:

- API: `apps/api/src/routes/cost-entries.ts`.
- Data: `CostEntry`, `Project.budget`, `Contract.value`.

## Legal Contract Review

Purpose:

Legal review applies company playbooks to contract language and creates
evidence-backed findings.

Capabilities:

- Load playbooks and contract context.
- Generate green/yellow/red legal findings.
- Identify clause deviations and fallback positions.
- Recommend action and escalation.
- Store evidence references.

Main implementation:

- Docs: `docs/company-playbook-procon-contract-review.md`.
- API/service: `apps/api/src/routes/legal-intelligence.ts`,
  `apps/api/src/services/legal-intelligence.ts`.
- Data: `ContractReviewFinding`, `ContractClauseExtraction`,
  `EvidenceReference`.

## Compliance Checks

Purpose:

Compliance checks evaluate proposed actions against company policy.

Capabilities:

- Load policy documents and operational context.
- Return proceed, proceed with conditions, requires review, or blocked.
- Identify risk areas such as delegation of authority, value changes, payment
  controls, anti-bribery/sanctions, HSE, and data protection.
- Store required actions and evidence.

Main implementation:

- Docs: `docs/company-policy-procon-compliance.md`.
- API/service: legal intelligence routes/services.
- Data: `PolicyDocument`, `ComplianceCheck`, `EvidenceReference`.

## Manager Q&A

Purpose:

Managers ask contract and project questions in natural language and receive
answers that point back to source evidence.

Capabilities:

- Store manager questions and context.
- Retrieve allowed contract/project/legal/audit context.
- Generate answer, confidence, citations, and recommended next steps.
- Preserve evidence references for later review.

Main implementation:

- API/service: legal intelligence routes/services.
- Data: `ManagerQuestion`, `AgentAnswer`, `EvidenceReference`.

## Audit Trail

Purpose:

Audit provides accountability and supports legal/compliance evidence.

Capabilities:

- Record important create/update/delete/approve/reject/escalate actions.
- Query audit logs by user, project, contract, milestone, approval, date range,
  and dashboard summary.
- Use audit records as evidence for later answers or reviews.

Main implementation:

- API: `apps/api/src/routes/audit-logs.ts`.
- Service: `apps/api/src/services/audit.ts`.
- Data: `AuditLog`.

## Multi-Organization Isolation

Purpose:

ProCon serves multiple organization types and must prevent cross-tenant data
leakage.

Capabilities:

- Associate users with organizations.
- Scope projects and downstream records to organizations.
- Apply auth middleware before protected product routes.
- Apply row-level scoping in backend routes/services.
- Keep UI role checks as convenience only, not security source of truth.

Main implementation:

- API: auth and RLS middleware.
- Data: `Organisation`, `User`, organization IDs on domain records.

## Admin Management

Purpose:

Admins manage users, organizations, projects, and contracts.

Capabilities:

- View admin dashboards.
- Manage users and activity state.
- Inspect projects/contracts across the admin scope.
- Keep operational and audit state visible for governance.

Main implementation:

- Web: `apps/web/app/(dashboard)/admin`.
- API: organizations/users/projects/contracts routes.

## Designed Product Agents

The fable handoff defines seven candidate product agents:

1. Contract intake agent.
2. Legal review agent.
3. Compliance decision agent.
4. Milestone operations agent.
5. Approval orchestration agent.
6. Contract Q&A agent.
7. Audit narrative agent.

These are product directions, not permission to bypass human review. Any agent
that touches legal/compliance verdicts, approvals, evidence, schema, or
authorization should be delivered through a story packet and high-risk
validation.

