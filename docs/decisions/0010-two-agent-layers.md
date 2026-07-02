# 0010 Two Agent Layers

Date: 2026-07-03

## Status

Accepted

## Context

ProCon documents mention candidate product agents such as contract intake,
legal review, compliance decision, approval orchestration, manager Q&A, and
audit narrative. Harness also uses the word agent for development-time coding
agents. Mixing these meanings would cause bad architecture choices.

## Decision

Use two distinct meanings:

- Development agents are coding agents operating under Harness intake, stories,
  decisions, proof, and traces.
- Product agents are ProCon runtime features described by
  `docs/fable-agentic-handoff.md` and
  `docs/legal-intelligence-agent-design.md`.

Harness governs how product agents are designed, implemented, reviewed, and
proven. Harness is not the runtime product-agent engine.

## Alternatives Considered

1. Treat Harness as the runtime agent framework. Rejected because the harness is
   repository process infrastructure, not app runtime.
2. Avoid the word agent in product docs. Rejected because the product roadmap
   already uses agent terminology and the distinction can be documented.

## Consequences

Positive:

- Development process and product architecture stay separate.
- Future product-agent stories can reuse existing API, service, worker, and
  evidence boundaries.

Tradeoffs:

- Intake must classify "agent" requests carefully.
- Docs must keep both vocabularies explicit.

## Follow-Up

- Phase 5 product-agent stories must state which product agent is being built
  and which ProCon boundary it plugs into.
