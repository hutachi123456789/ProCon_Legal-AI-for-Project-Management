# E01 Product Agents

## Purpose

This epic turns the seven candidate ProCon product agents into Harness-native
planning objects. These are runtime product features, not development agents.
Harness governs their story packets, risk lane, proof, and review path.

## Source Material

- `docs/fable-agentic-handoff.md`
- `docs/legal-intelligence-agent-design.md`
- `docs/product/README.md`
- `docs/decisions/0010-two-agent-layers.md`
- `docs/decisions/0011-product-agent-guardrails.md`
- `docs/FEATURE_INTAKE.md`
- `docs/ARCHITECTURE.md`

## Shared Guardrails

- Humans approve legal, compliance, and contractual commitments.
- Agent outputs that influence decisions keep visible evidence references.
- Product agents use existing API, service, worker, audit, and RBAC boundaries.
- Long-running agent work runs through BullMQ workers or scheduled jobs.
- Provider secrets, private contracts, and customer data never enter git.
- Harness is not the runtime agent framework.

## Agent Map

| Product agent | Story | Lane | Natural boundary | Required decisions | Human approval boundary |
| --- | --- | --- | --- | --- | --- |
| Contract Q&A agent | `US-P01-contract-q-and-a-agent-first-slice.md` | normal | `apps/api/src/services/legal-intelligence.ts`, `POST /api/v1/legal/manager-questions`, `ManagerQuestion`, `AgentAnswer`, `EvidenceReference` | Agent answer evidence rules; LLM composition can wait until deterministic retrieval proof passes | Answers are advisory; manager/legal reviewer approves commitments |
| Legal review agent | `US-P02` planned | high-risk | legal intelligence routes and service, playbooks, clauses, findings | Legal finding severity rules; evidence retention; escalation owner | Legal/Contract Manager reviews red/yellow findings before action |
| Compliance decision agent | `US-P03` planned | high-risk | compliance checks in legal intelligence service, policy docs, approvals | Four-verdict contract; blocked/requires-review authority | ProCon Manager, Legal, Procurement, Finance, HSE, or Compliance approve as policy requires |
| Approval orchestration agent | `US-P04` planned | high-risk | `apps/api/src/services/approval.ts`, `apps/api/src/workers/sla-checker.ts`, approval routes | Escalation event model; reminder authority; audit evidence | ProCon Manager remains final decision maker |
| Contract intake agent | `US-P05-contract-intake-agent-first-slice.md` | normal | contract upload route, parser queue, storage metadata, `contract-parser.worker.ts` | Upload quality rules; duplicate-version handling; queue event model | Human fixes bad metadata or poor file quality before extraction proceeds |
| Milestone operations agent | `US-P06` planned | normal | milestones routes, accepted extraction items, RAG updater | Milestone recommendation state; conflict handling | Human accepts milestone plan changes before commitments |
| Audit narrative agent | `US-P07` planned | normal | audit log query surface, evidence references, legal briefs | Narrative retention and source coverage rules | Narrative is read-only until reviewer approves external use |

## Event Model Recommendation

Use existing queue and worker infrastructure before adding a new runtime agent
framework:

- Contract upload and version events enqueue intake checks.
- Extraction review confirmation can enqueue milestone and legal-review work.
- Approval creation and SLA changes can enqueue orchestration checks.
- Audit, answer, finding, and compliance records remain durable PostgreSQL
  evidence; Redis is coordination only.

## State Recommendation

Prefer extending existing legal-intelligence and audit models before adding a
new generic agent-memory table. `ManagerQuestion`, `AgentAnswer`, and
`EvidenceReference` already form the first agent-memory substrate for Q&A.

## Story Order

1. `US-P01`: read-only Contract Q&A first slice.
2. `US-P05`: bounded Contract intake quality-check first slice.
3. `US-004`: RBAC multi-org proof before high-risk agent implementation.
4. `US-P02`, `US-P03`, `US-P04`: high-risk legal/compliance/approval agents.
5. `US-P06`, `US-P07`: milestone operations and audit narrative once evidence
   and audit proof are stronger.

## Validation Baseline

Every product-agent story starts with:

- `pnpm --filter api test`
- `NODE_OPTIONS=--max-old-space-size=8192 turbo lint --concurrency=1`
- A story-specific integration test before implementation is called complete.
- High-risk stories also need multi-org visibility, audit/evidence, and human
  approval proof.

## Unresolved Questions

- Which runtime agent framework, if any, should be adopted after deterministic
  service proof exists?
- Should product-agent run traces become first-class audit records or a separate
  schema linked to audit and evidence records?