# 0009 Harness Local Customization Convention

Date: 2026-07-03

## Status

Accepted

## Context

Harness files come from upstream, but ProCon needs local risk rules, glossary
terms, architecture boundaries, product truth pointers, and proof matrix rows.
Future upstream refreshes should not erase local project knowledge.

## Decision

Store ProCon-specific guidance directly in harness-owned files when the file is
intended to be project-local (`AGENTS.md`, `docs/ARCHITECTURE.md`,
`docs/product/README.md`, `docs/TEST_MATRIX.md`) or in clearly titled local
sections when extending generic policy (`docs/FEATURE_INTAKE.md`,
`docs/GLOSSARY.md`).

Do not edit inside `<!-- HARNESS:BEGIN -->` / `<!-- HARNESS:END -->` blocks
except through the installer or an explicit shim refresh. Put local `AGENTS.md`
content above the marked block.

## Alternatives Considered

1. Keep all local content in separate `.local.md` companions. Safer for upstream
   refreshes, but harder for new agents to discover.
2. Modify upstream blocks directly. Convenient, but fragile and likely to be
   overwritten by refresh tooling.
3. Fork the harness docs. Maximum control, but creates avoidable maintenance
   drift.

## Consequences

Positive:

- Agents can find ProCon rules in the documents they already read.
- Future shim refreshes keep local content outside marked blocks.
- Upstream generic decisions remain intact.

Tradeoffs:

- Some generic files now contain local sections that need review after upstream
  refreshes.
- ProCon-local ADR numbering starts after the installed generic decisions.

## Follow-Up

- During Phase 3 import, register these local decisions in the durable layer.
- If an upstream refresh rewrites a localized full file, restore the ProCon
  section from Git history and add a backlog item.
