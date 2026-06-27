# ProCon — AI-Powered Construction Contract Management

ProCon is an AI-driven contract intelligence platform for construction, EPC, procurement, and Turnaround (TAR) project teams. It turns static PDF/DOCX contracts into structured, reviewable, and operational data that managers can use to track obligations, milestones, risks, approvals, and compliance decisions in real time.

Contract management in complex projects is often spread across files, spreadsheets, emails, and manual review notes. ProCon centralizes that workflow: AI extracts key contract data, rule-based validation checks it against company policy, human reviewers confirm or correct the output, and every decision becomes part of a continuously improving source of truth.

The platform is built around one practical goal: help project leaders answer contract questions faster without losing evidence, auditability, or human control. Legal AI review, compliance checks, and manager Q&A are designed to show citations and source references wherever possible, so high-level decisions can be traced back to contract clauses, policies, and playbooks.

## Features

- **AI Contract Parsing** — Upload PDF/DOCX contracts and extract milestones, obligations, penalties, payment triggers, equipment lists, and key dates. Includes OCR fallback for scanned documents.
- **Legal AI Review** — Review extracted clauses against company playbooks, flag legal risk, recommend actions, and show source citations.
- **Compliance Checks** — Evaluate proposed actions against internal policy or regulatory rules before managers approve risky steps.
- **Manager Q&A** — Ask contract, policy, and risk questions in natural language with evidence references for auditability.
- **Contract Version Diff** — Side-by-side PDF comparison with text-level highlighting (additions, deletions, modifications), synchronized scrolling, and keyboard navigation.
- **Individual Milestone Review** — Accept or reject each AI-extracted milestone individually. Accepted milestones are created instantly; rejected milestones require a reason and are removed from the review queue.
- **ProCon Command Dashboard** — Real-time KPIs with RAG status donut chart, cumulative cost burn vs planned budget, contracts-at-risk table, and overdue milestone panel.
- **Milestone Tracker** — Visual milestone management grouped by status (overdue, in progress, not started, complete, waived) with one-click status transitions.
- **Approval Workflow** — Role-based approval with SLA countdown timers. All roles escalate to ProCon Manager (tar_manager) for final decision. Automatic escalation for overdue approvals.
- **Multi-Org Isolation** — Owner organizations and contractor organizations see only their relevant data. Authorization enforced at the application middleware layer.
- **RAG Status Engine** — Automated Red/Amber/Green health scoring per contract based on milestone delays and budget burn rate.
- **Source Verification** — Click any AI-extracted item to highlight the exact clause in the original PDF with fuzzy Levenshtein matching.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), TanStack Query, Zustand, shadcn/ui, Recharts, Tailwind CSS 3 |
| Backend | Fastify 5, Prisma ORM, Zod validation, BullMQ + Redis |
| AI | OpenAI Responses API with Structured Outputs, pdf-parse, mammoth, tesseract.js (OCR) |
| Database | PostgreSQL 16, Redis 7 |
| Auth | Clerk (multi-org RBAC), `SKIP_AUTH=true` for local dev |
| Storage | Supabase Storage |

## Architecture

```
TAR-Contract-Management-Platform/
  apps/
    web/          # Next.js 14 frontend (:3000)
    api/          # Fastify 5 REST API (:3001)
      src/
        routes/       # API endpoints
        services/     # Business logic, AI extraction, diff engine
        workers/      # BullMQ contract parser, SLA checker
        middleware/   # Auth + RLS
      prisma/         # Schema + migrations + seed
  packages/
    shared/       # TypeScript types shared between web and api
```

The API server, BullMQ worker, and SLA checker run as **separate processes**.

### AI Extraction Pipeline

```
Upload PDF/DOCX -> Store in Supabase Storage -> Extract text (pdf-parse / mammoth / OCR fallback)
  -> Chunk (4000 tokens, 200 overlap)
  -> OpenAI Responses API structured extraction per chunk
  -> Merge results -> Individual review (Accept/Reject per milestone)
  -> Accepted items become milestones instantly
```

### Contract Diff Pipeline

```
Select 2 versions -> Backend downloads both files from S3
  -> Extract text with page info (extractFromPdfWithPages)
  -> Word-level diff (diff npm package)
  -> Frontend renders side-by-side with text-layer highlighting
```

## Prerequisites

- **Node.js** 20+
- **pnpm** 10+
- **Docker** (for PostgreSQL and Redis)

## Getting Started

```bash
# 1. Clone and install
git clone <repo-url>
cd TAR-Contract-Management-Platform
pnpm install

# 2. Set up environment
# Create .env in both root and apps/api/ with:
#   DATABASE_URL="postgresql://postgres:password@localhost:5432/tar_platform"
#   REDIS_URL="redis://localhost:6379"
#   SKIP_AUTH="true"
#   LLM_PROVIDER="openai"
#   OPENAI_API_KEY="your-openai-api-key"
#   OPENAI_MODEL="gpt-5.5"
#   SUPABASE_URL="https://your-project.supabase.co"
#   SUPABASE_SERVICE_KEY="your-service-key"
#   SUPABASE_STORAGE_BUCKET="contracts"

# 3. Start infrastructure
docker-compose up -d    # PostgreSQL 16 + Redis 7

# 4. Set up database
pnpm db:migrate         # Run Prisma migrations
pnpm db:seed            # Seed demo data (orgs, users, sample contracts)

# 5. Start development
pnpm dev                # Starts both web (:3000) and api (:3001)
```

### Additional Processes

```bash
# BullMQ worker for async contract parsing (required for AI extraction)
cd apps/api && pnpm worker:dev

# SLA breach checker (runs every 30 min, escalates overdue approvals)
cd apps/api && pnpm sla-checker:dev

# RAG status updater (runs every hour, refreshes dashboard cache)
cd apps/api && pnpm rag-updater:dev
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start web + api in development |
| `pnpm build` | Build all packages |
| `pnpm lint` | Lint all packages |
| `pnpm db:migrate` | Run Prisma migrations |
| `pnpm db:seed` | Seed demo data |

## Deployment

See [docs/deployment-guide.md](docs/deployment-guide.md) for required services, environment variables, production migration steps, and smoke tests.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for branch, commit, pull request, testing, and security guidelines.

## Database Schema

Nine models: **Organisation** -> **User**, **Project** -> **Contract** -> **ContractVersion**, **Contract** -> **Milestone** -> **ApprovalRequest**, **CostEntry**, **AuditLog**.

Key enums:
- `RagStatus`: green, amber, red
- `AiExtractionStatus`: pending -> processing -> review -> confirmed / failed
- `MilestoneSource`: ai_extracted, manual
- `ApprovalStatus`: pending, approved, rejected, escalated, expired

## Roles

| Role | Capabilities |
|------|-------------|
| `tar_manager` | Full access: create projects, upload/delete contracts, parse AI, manage milestones, approve/reject, admin panel |
| `procurement` | Parse AI, approve/reject |
| `contractor` | View own contracts, complete assigned milestones |

## License

Proprietary — Hackathon project.
