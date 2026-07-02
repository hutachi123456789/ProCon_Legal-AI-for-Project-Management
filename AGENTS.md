# Agent Instructions

## ProCon Project Notes

ProCon is an AI contract intelligence platform for construction, EPC,
procurement, and TAR project teams. Users upload PDF/DOCX contracts, AI extracts
operational and legal data, humans review risky outputs, and the system tracks
milestones, approvals, costs, RAG health, legal findings, compliance decisions,
manager Q&A, and audit evidence.

## Stack And Commands

- Monorepo: pnpm 10 + Turborepo.
- Web: Next.js 14 App Router in `apps/web`, served on `:3000`.
- API: Fastify 5 in `apps/api`, served on `:3001`.
- Data: Prisma + PostgreSQL 16, Redis 7 + BullMQ, Supabase Storage.
- Auth: Clerk multi-org auth/RBAC; `SKIP_AUTH=true` only for local dev.
- Background processes: API server, contract parser worker, SLA checker, and
  RAG updater are separate long-running processes.

Common commands:

- `pnpm dev` starts web and API.
- `pnpm build` builds all packages.
- `pnpm lint` runs Turbo lint/type checks. If Turbo concurrency exhausts memory
  on Windows, use `NODE_OPTIONS=--max-old-space-size=8192 pnpm exec turbo lint
  --concurrency=1`.
- `pnpm db:migrate`, `pnpm db:deploy`, `pnpm db:seed` manage Prisma.
- `pnpm worker:dev`, `pnpm sla-checker:dev`, `pnpm rag-updater:dev` run the
  separate workers.

## Vocabulary

In this repo, RAG means Red/Amber/Green contract health scoring, not
retrieval-augmented generation. See `docs/GLOSSARY.md` before interpreting
`rag-computer.ts`, `rag-updater.ts`, or dashboard RAG language.

## Agent Layers

Keep two agent layers separate:

- Development agents are coding agents governed by this harness.
- Product agents are ProCon app features described in
  `docs/fable-agentic-handoff.md` and
  `docs/legal-intelligence-agent-design.md`.

The harness governs how product agents are planned, built, reviewed, and proven;
it is not a runtime product-agent framework.

## High-Risk Zones

Treat changes as high-risk when they touch:

- `apps/api/src/middleware/` auth, RLS, or authorization behavior.
- `apps/api/src/services/rbac.ts`.
- `apps/api/src/services/approval.ts`.
- `apps/api/src/services/legal-intelligence.ts`.
- `apps/api/prisma/schema.prisma` or any migration.
- Evidence reference storage, source citation behavior, audit logging, or
  multi-org data visibility.
- Compliance verdicts, legal risk severity, approval SLA escalation, or
  contractual commitment workflows.

<!-- HARNESS:BEGIN -->
## Harness

This repo uses Harness. Before work, read:

- `README.md`
- `docs/HARNESS.md`
- `docs/FEATURE_INTAKE.md`
- `docs/ARCHITECTURE.md`
- `docs/CONTEXT_RULES.md`
- `docs/TOOL_REGISTRY.md`
- `scripts/bin/harness-cli query matrix` on macOS/Linux, or `.\scripts\bin\harness-cli.exe query matrix` on Windows

Use the Rust Harness CLI at `scripts/bin/harness-cli` on macOS/Linux or
`scripts/bin/harness-cli.exe` on Windows as the main operational tool. Before a
step that could use an external tool, run `scripts/bin/harness-cli query tools
--capability <name> --status present` to see what is equipped; an absent
capability is a clean skip.
<!-- HARNESS:END -->
