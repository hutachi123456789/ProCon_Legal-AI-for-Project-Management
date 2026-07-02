# 0011 Product Agent Guardrails

Date: 2026-07-03

## Status

Accepted

## Context

ProCon's differentiator is evidence-backed legal and project decision support.
Product agents may eventually recommend actions, answer legal questions,
evaluate compliance, create milestone plans, or summarize audit narratives.
Those behaviors can affect legal, contractual, financial, or multi-org trust.

## Decision

Product-agent implementation must preserve these guardrails:

- Humans approve legal, compliance, and contractual commitments.
- AI-generated legal findings, compliance checks, manager answers, and audit
  narratives keep visible citations or evidence references.
- Product agents must respect the same auth, RLS, RBAC, and multi-org
  visibility boundaries as normal API routes.
- Long-running product-agent work runs through workers or queues, not browser
  side effects.
- Provider secrets and private contract documents are never committed.

## Alternatives Considered

1. Let product agents take direct action after confidence thresholds. Rejected
   for legal/compliance risk and auditability.
2. Store product-agent traces only in Redis. Rejected because Redis is
   ephemeral and not suitable for legal evidence.
3. Disable agentic features until all proof exists. Too conservative; the
   roadmap can proceed through high-risk stories and proof gates.

## Consequences

Positive:

- Product-agent work aligns with the platform promise: faster answers without
  losing evidence, auditability, or human control.
- Security and legal review boundaries remain first-class.

Tradeoffs:

- Product-agent stories require stronger validation and often high-risk lanes.
- Some automation may be slower because human approval remains in the loop.

## Follow-Up

- Add integration tests for multi-org visibility before high-risk product-agent
  stories.
- Add tests around `EvidenceReference` behavior before LLM-composed manager
  answers replace deterministic composition.
