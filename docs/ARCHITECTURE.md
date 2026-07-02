# Architecture

This document is the development-agent boundary map for ProCon. Product detail
lives in `README.md`, `docs/product/README.md`, and the referenced product
documents. This file tells agents where code belongs and which boundaries must
not be crossed.

## System Shape

```text
apps/web                 browser UI, local state, API client
  -> apps/api            Fastify routes and middleware
      -> services        business rules, AI, legal intelligence, approvals
          -> prisma      durable records in PostgreSQL
          -> redis       BullMQ queues and worker coordination
          -> storage     Supabase/S3 contract files
      -> workers         async parser, SLA checker, RAG updater
packages/shared          API-facing TypeScript DTOs shared by web and API
```

The web app never talks directly to PostgreSQL, Redis, Supabase Storage, or LLM
providers. It talks through `apps/web/lib/api-client.ts` to Fastify routes under
`/api/v1`.

## Runtime Surfaces

| Surface | Code path | Responsibility |
| --- | --- | --- |
| Web app | `apps/web/app`, `apps/web/components`, `apps/web/lib` | Dashboard, workspace, contract detail, legal page, approvals, admin, source verification, diff UI |
| API server | `apps/api/src/server.ts`, `apps/api/src/routes/*` | HTTP boundary, auth/RLS/authorization, request validation, route composition |
| Business services | `apps/api/src/services/*` | Contract parsing orchestration, legal intelligence, approvals, audit, RAG scoring, cost, diff, storage |
| Workers | `apps/api/src/workers/*` | Long-running contract parser, SLA checker, RAG updater |
| Database | `apps/api/prisma/schema.prisma`, migrations | Multi-org contract operations, legal intelligence, evidence, audit records |
| Shared contracts | `packages/shared/types/*` | DTOs and API-facing types shared by web and API |

## Boundary Rules

1. Web code uses API clients and shared DTOs. It must not import Prisma,
   backend services, Redis clients, provider SDKs, or server-only env vars.
2. API routes own HTTP parsing, response shape, route-level authorization, and
   orchestration. They should delegate business rules to services.
3. Services own product behavior and may use Prisma, queues, storage, and
   provider clients. They must not assume a browser or React runtime.
4. Workers communicate through BullMQ jobs and durable database records. They
   must not depend on web state.
5. `packages/shared` is API-facing type surface only. Do not put backend
   implementation logic or provider clients there.
6. Multi-org isolation is enforced in middleware and RBAC services. Services
   must not bypass those checks when they accept user-scoped inputs.
7. Audit logs are product evidence. Application logs are operational telemetry.
   Do not substitute one for the other.

## Route To Service Map

| Route module | Primary services and records |
| --- | --- |
| `contracts.ts` | `queue.ts`, `storage.ts`, `diff/*`, contract/version/milestone records |
| `legal-intelligence.ts` | `legal-intelligence.ts`, playbooks, policies, clauses, findings, compliance, briefs, questions, answers, evidence |
| `milestones.ts` | Milestone records, approval service, audit service |
| `approvals.ts` | `approval.ts`, `email.ts`, audit service |
| `cost-entries.ts` | Cost records, dashboard/RAG inputs |
| `projects.ts` | Project and contract visibility; RBAC must remain intact |
| `audit-logs.ts` | Audit query surface; no mutation outside audit service helpers |
| `users.ts`, `organisations.ts`, `auth.ts` | Account, org, and Clerk synchronization |

## Worker Boundaries

- `contract-parser.worker.ts` handles queued contract parsing. It downloads the
  contract file, extracts text, calls the selected extractor, and writes review
  data back to contract/version records.
- `sla-checker.ts` scans pending approvals and escalates overdue items.
- `rag-updater.ts` recomputes Red/Amber/Green contract health.

Workers are separate deployment units. If behavior needs to run reliably after
upload, approval, or schedule boundaries, model it as a route-triggered job or
worker process rather than a web-side effect.

## AI Provider Boundary

Provider selection belongs behind `apps/api/src/services/ai/llm-client.ts` and
extractor variants. New LLM providers must preserve:

- structured extraction schema compatibility,
- source/citation traceability,
- timeout and error behavior that keeps contracts in a valid extraction status,
- no provider secrets in the repository.

## Legal And Evidence Boundary

Legal intelligence changes are high-risk. The following contracts must be
preserved unless a decision record explicitly changes them:

- Human approval remains required for legal, compliance, and contractual
  commitments.
- AI legal findings and manager answers keep visible evidence references.
- Evidence source types stay aligned with `LegalSourceType` in Prisma and
  `packages/shared/types/legal-intelligence.types.ts`.
- Compliance verdicts remain one of: proceed, proceed with conditions, requires
  review, blocked.

## Data Boundary

Prisma schema or migration changes are high-risk because they can affect
tenant isolation, auditability, and evidence chains. Before changing schema:

- read `apps/api/prisma/schema.prisma`,
- identify affected routes, services, web DTOs, and shared types,
- update validation expectations in `docs/TEST_MATRIX.md`,
- create or update a decision record when ownership, retention, identity, or
  evidence contracts change.

## Product-Agent Insertion Points

Future product agents should attach to existing system boundaries:

| Product agent | Natural boundary |
| --- | --- |
| Contract intake agent | upload route + contract parser queue |
| Legal review agent | legal-intelligence service + playbook models |
| Compliance decision agent | legal-intelligence service + policy models |
| Milestone operations agent | milestone service/routes + RAG updater |
| Approval orchestration agent | approval service + SLA checker |
| Contract Q&A agent | manager question flow + EvidenceReference |
| Audit narrative agent | audit log query surface + evidence records |

Development agents must use the harness process to build these product agents.
Do not treat Harness as the runtime framework for them.
