# ProCon Architecture

This document describes the current ProCon product architecture as implemented
in the repository and as constrained by the product contract documents.

ProCon is a contract intelligence system for construction, EPC, procurement,
and turnaround work. Its core promise is to turn large contract packages into
trackable project obligations, evidence-backed legal/compliance decisions,
milestone operations, and management answers without losing human approval or
source traceability.

## Architecture Goals

- Keep owner, EPC contractor, and PMC data isolated by organization.
- Preserve source evidence for AI-generated legal, compliance, and management
  outputs.
- Route long-running parsing, RAG health recomputation, and SLA checks through
  workers instead of browser-only side effects.
- Keep the browser as an API client, not a direct database or provider client.
- Allow legal, compliance, milestone, and approval workflows to share the same
  contract, project, audit, and evidence model.
- Make Red/Amber/Green contract health visible to managers while preserving the
  detailed operational records behind the status.

## System Context

```mermaid
flowchart LR
  User["Project, procurement, legal, PMO, admin users"] --> Web["Next.js web app"]
  Web --> API["Fastify API"]
  API --> DB["PostgreSQL via Prisma"]
  API --> Redis["Redis and BullMQ"]
  API --> Storage["Supabase Storage"]
  API --> AI["AI providers through service boundary"]
  Redis --> Parser["Contract parser worker"]
  Redis --> Rag["RAG health updater"]
  Redis --> Sla["SLA checker"]
  Parser --> DB
  Parser --> Storage
  Rag --> DB
  Sla --> DB
```

## Runtime Services

| Service | Entry point | Responsibilities | Main dependencies |
| --- | --- | --- | --- |
| Web app | `apps/web` | Dashboard UI, contract register, upload flows, legal workspace, approvals, admin screens. | API client, Clerk frontend auth |
| API server | `apps/api/src/server.ts` | HTTP API, auth/RLS middleware, route registration, file download routes, readiness checks. | Fastify, Prisma, Redis, storage, AI services |
| Contract parser worker | `apps/api/src/workers/contract-parser.worker.ts` | Extract text, run AI extraction, persist extraction status/results, prepare review data. | BullMQ, storage, AI services, Prisma |
| RAG updater | `apps/api/src/workers/rag-updater.ts` | Recompute Red/Amber/Green project and contract health after operational changes. | BullMQ, Prisma, RAG computer |
| SLA checker | `apps/api/src/workers/sla-checker.ts` | Find overdue approvals and move them into escalated/expired states as policy requires. | Prisma, approval service, audit |

The deployment guide treats these as separate deployable processes. They can
share the same codebase but should not be collapsed into a single request-time
process in production.

## Boundary Rules

The architecture boundary map in `docs/ARCHITECTURE.md` is authoritative:

- `apps/web` calls the API through `apps/web/lib/api-client.ts`.
- Web code must not import Prisma, backend services, storage SDKs, or AI
  provider SDKs.
- API routes translate HTTP into domain service calls and DTOs.
- Domain services own business decisions such as approval routing, legal
  evaluation, audit logging, source location, and RAG health.
- Workers own long-running or scheduled work.
- Provider-specific AI code stays behind `apps/api/src/services/ai/*`.
- Shared TypeScript contracts live in `packages/shared/types/*`.

## Frontend Architecture

The web app is a Next.js dashboard application. Its main product areas are:

- Workspace and project dashboards under `apps/web/app/(dashboard)/workspace`.
- Contract register and contract detail pages under the project workspace.
- Legal intelligence workspace under `apps/web/app/(dashboard)/legal`.
- Approval, procurement, user work, and admin pages under
  `apps/web/app/(dashboard)`.
- Contract evidence components such as `source-panel.tsx`, `pdf-viewer.tsx`,
  and diff viewer components under `apps/web/components/contracts`.

The frontend consumes typed API wrappers from `apps/web/lib/api-client.ts`.
Those wrappers mirror the product modules: projects, contracts, legal,
milestones, approvals, organizations, and users.

## API Architecture

The Fastify API exposes health endpoints, file download endpoints, and protected
`/api/v1` product routes.

| Route module | Product responsibility |
| --- | --- |
| `projects.ts` | Project CRUD, project dashboards, Gantt/project schedule data. |
| `contracts.ts` | Contract upload, parsing jobs, extraction review, source text, clause location, versioning, diff, file access. |
| `milestones.ts` | Milestone list/create/update/complete/overdue workflows. |
| `approvals.ts` | Pending/history views, approval decisions, escalation. |
| `cost-entries.ts` | Cost capture, approval, project cost summaries. |
| `legal-intelligence.ts` | Playbooks, policies, legal records, contract review, compliance checks, manager questions. |
| `audit-logs.ts` | Audit list, scoped audit views, dashboard audit summary. |
| `organisations.ts`, `users.ts`, `auth.ts` | Tenant, user, and session-facing identity APIs. |

Protected API routes are wrapped in authentication and row-level scoping
middleware. File download routes are intentionally outside the protected route
scope but still validate contract/version identity and object key prefixes.

## Data Architecture

The Prisma schema in `apps/api/prisma/schema.prisma` is the current database
source of truth.

Core operational entities:

- `Organisation`: tenant boundary for owner, EPC contractor, and PMC users.
- `User`: Clerk-linked identity, role, organization, and activity state.
- `Project`: contract workspace with budget, dates, status, RAG status, and
  organization ownership.
- `Contract`: commercial/legal contract record tied to project, department,
  spending type, versions, milestones, costs, findings, and compliance checks.
- `ContractVersion`: uploaded file versions, extracted text, parsed AI result,
  diff baselines, and current version pointer.
- `Milestone`: operational obligations and payment/inspection/handover events.
- `ApprovalRequest`: human approval workflow for milestones and cost changes.
- `CostEntry`: project/contract cost capture and approval state.
- `AuditLog`: immutable-ish activity evidence for important actions.

Legal intelligence entities:

- `CompanyPlaybook`: review rules, clause positions, and severity guidance.
- `PolicyDocument`: compliance policies and decision rules.
- `ContractClauseExtraction`: extracted clause/evidence records.
- `ContractReviewFinding`: legal review findings with risk level, evidence, and
  recommendation.
- `ComplianceCheck`: policy decision result such as proceed, proceed with
  conditions, requires review, or blocked.
- `ManagerQuestion`: stored management question and context.
- `AgentAnswer`: answer content, confidence, model metadata, and citation data.
- `EvidenceReference`: normalized references back to contract, clause, policy,
  playbook, audit, approval, milestone, cost, or user note sources.

## Domain Modules

### Projects And Dashboard Health

Projects aggregate contract, milestone, approval, and cost state. The RAG
computer turns that state into Red/Amber/Green health signals for manager
dashboards. The RAG updater worker keeps those signals current after relevant
changes.

### Contract Intake And Extraction

The contract module owns upload, parsing, extraction review, versioning, source
lookup, and diff. Uploaded files are stored in Supabase Storage and tracked by
contract/version records. Extraction output is represented with shared
`ExtractionResult` types: milestones, obligations, penalty clauses, payment
triggers, key dates, and equipment lists.

### Milestone Operations

Milestones can be AI-extracted or manually created. They carry type, status,
source, confidence, source location, due date, value, approval requirement, and
contract/project links. Completing a milestone can trigger approval flow.

### Approval Orchestration

Approvals bind operational events to human decisions. The approval service
resolves approvers, creates requests, handles decisions, and escalates overdue
items. The SLA checker handles scheduled escalation/expiry.

### Cost And Budget Tracking

Cost entries connect contract execution to project budget burn. They are typed
by cost category and currency, can require approval, and feed project cost
summary and health views.

### Legal Intelligence

Legal intelligence turns contracts, playbooks, policies, audit records, and
milestones into review findings, compliance decisions, briefs, and management
answers. The key architectural rule is that legal/manager outputs must keep
evidence references so users can inspect why the answer exists.

### Audit

Audit logging is a cross-cutting service. It records create/update/delete,
approve/reject/escalate, and related actions by user, organization, and domain
object. Audit records also serve as evidence sources for legal and management
answers.

## AI Architecture

AI is a backend service concern. Provider-specific clients live under
`apps/api/src/services/ai/*`, while route and worker code interact with stable
service contracts.

The contract extraction flow is:

1. User uploads a contract file.
2. API stores file metadata and object key.
3. A parse job is enqueued.
4. Parser worker extracts text from PDF/DOCX.
5. AI extraction runs against a schema-driven prompt.
6. Extraction status and structured output are stored on the contract version.
7. User reviews and confirms extracted milestones/obligations.
8. Confirmed records become durable milestones and related operational data.

The legal intelligence flow is:

1. User selects a contract or asks a management/legal question.
2. Service loads allowed contract, playbook, policy, milestone, approval, audit,
   and cost context.
3. AI produces findings, decisions, or answers.
4. Service persists outputs with citations/evidence references.
5. UI displays both the result and the evidence trail.

## Contract Versioning, Diff, And Source Verification

Contract versions preserve uploaded files, extracted text, and current-version
state. Version diff compares old and new contract text so users can inspect
changed clauses and operational impact.

Source verification depends on:

- stored contract/version file keys,
- extracted text/source locations,
- source panel and PDF viewer UI,
- API routes for source text and clause location,
- evidence references for legal and manager outputs.

The product rule is simple: a decision that affects legal, compliance, or
management trust should point back to a source.

## Security And Tenant Isolation

Security-sensitive architecture rules:

- Clerk provides identity; API auth middleware binds requests to users.
- Row-level scoping middleware constrains API work to the user's organization.
- Role and RBAC logic belongs in backend services, not UI-only checks.
- Organization IDs on projects, contracts, milestones, approvals, costs, and
  audit records are part of tenant isolation.
- Storage keys for contract files must remain scoped to the contract/version
  being requested.
- AI prompts and outputs must not bypass tenant scoping or expose data across
  organizations.

## Deployment Architecture

Production deployment requires:

- Web app service.
- API server service.
- Contract parser worker.
- SLA checker worker.
- RAG updater worker.
- PostgreSQL database.
- Redis for queues.
- Supabase Storage for contract files.
- Clerk for authentication.
- AI provider configuration.

Each deployable should expose health/observability suitable for rollback
decisions. The API readiness endpoint validates database and Redis connectivity.

## Architectural Risks And Gaps

These are not necessarily defects, but areas that require care when extending
the system:

- The product docs contain older implementation-guide examples that may not
  match the current Prisma schema. The schema and current code are authoritative
  for implementation details.
- Several product behaviors are implemented as workflows but have incomplete
  automated proof in the Harness matrix. Treat high-risk changes to auth,
  evidence, legal decisions, compliance decisions, and approvals as requiring
  expanded validation.
- AI provider behavior must remain behind service boundaries so providers can
  change without changing route/UI contracts.
- Legal/compliance outputs must remain human-reviewable and evidence-backed;
  do not turn them into silent automatic commitments.
