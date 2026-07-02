# Fable Agentic Handoff

## Purpose

This repository is prepared as a scan-ready handoff for analyzing where agentic features should be inserted into ProCon, an AI-powered construction contract management platform.

The current app already has contract upload, AI parsing, legal review, compliance checks, dashboarding, milestone review, approvals, and role-based workflows. Fable can use this document as a starting map, then inspect the code directly for deeper structure.

## Current Local Revisions

- Frontend now uses the bundled local Geist font instead of fetching Google Fonts during local development.
- Prisma query logging is opt-in through `PRISMA_QUERY_LOG=true`, reducing local API noise and request overhead.
- pnpm build-script approvals are captured in `pnpm-workspace.yaml` for pnpm 11 compatibility.
- Sanitized `.env.example` files were added for root, API, and web setup.

Runtime-only files are intentionally excluded: `.env`, `.local-storage`, `.next`, `.turbo`, `node_modules`, PDFs, DOCX files, and generated caches.

## Key App Surfaces

- `apps/web/app/(dashboard)/workspace/[projectId]/contracts/[contractId]/page.tsx`
  Contract detail, AI extraction review, milestones, source verification, version actions.
- `apps/web/app/(dashboard)/legal/page.tsx`
  Legal playbook, policy, compliance, and legal intelligence user surface.
- `apps/api/src/routes/contracts.ts`
  Contract upload, versioning, parsing triggers, extraction retrieval, file serving.
- `apps/api/src/routes/legal-intelligence.ts`
  Legal review and compliance API surface.
- `apps/api/src/workers/contract-parser.worker.ts`
  Async extraction worker entry point.
- `apps/api/src/services/ai/`
  Chunking, prompts, schema, extraction, and provider clients.
- `apps/api/src/services/legal-intelligence.ts`
  Rule and playbook-oriented legal analysis logic.
- `apps/api/src/services/rag-computer.ts`
  Contract health scoring logic.

## Candidate Agentic Insert Points

1. Contract intake agent
   - Watches uploaded contracts.
   - Checks file quality, missing metadata, duplicate versions, and parse readiness.
   - Routes to extraction or asks for human correction.

2. Legal review agent
   - Uses extracted clauses, company playbooks, and policies.
   - Produces risk findings, negotiation positions, citations, and reviewer tasks.

3. Compliance decision agent
   - Evaluates proposed manager actions before approval.
   - Explains pass, fail, or needs-review outcomes with evidence.

4. Milestone operations agent
   - Converts accepted extraction items into milestone plans.
   - Detects overdue, blocked, or conflicting milestone states.

5. Approval orchestration agent
   - Monitors pending approvals and SLA deadlines.
   - Recommends escalation, reminders, or consolidation.

6. Contract Q&A agent
   - Answers project manager questions over contracts, policies, playbooks, milestones, and audit logs.
   - Should cite source clauses and business records.

7. Audit narrative agent
   - Summarizes who decided what, when, based on which evidence.
   - Useful for TAR project closeout and legal traceability.

## Suggested Analysis Questions For Fable

- Which current API routes should become tools for future agents?
- Which data entities need agent-readable summaries or embeddings?
- Where should durable agent state live: PostgreSQL tables, Redis jobs, audit logs, or a new agent memory table?
- Which decisions must require human approval?
- Which existing worker jobs should become agent workflows?
- What event model should trigger agent runs after upload, review, approval, or milestone changes?

## Guardrails

- Preserve human approval for legal, compliance, and contractual commitments.
- Keep source citations visible for AI-generated findings.
- Do not store provider secrets in the repository.
- Keep multi-org isolation enforced in middleware and service layers.
- Prefer asynchronous workers for long-running AI workflows.

## Local Setup Summary

```bash
pnpm install
docker-compose up -d
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm db:migrate
pnpm db:seed
pnpm dev
pnpm worker:dev
```

Unresolved questions:

- What agent framework should be used for execution?
- Should agent traces be stored as first-class audit log records or in a separate agent run schema?
- Should Fable target a design-only plan first, or produce implementation-ready patches?
