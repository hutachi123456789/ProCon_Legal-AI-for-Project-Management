# Documentation Map

This directory holds the project harness, product contract, architecture notes,
validation references, and durable implementation records for ProCon.

## Main Files

- `HARNESS.md`: how humans and agents collaborate.
- `FEATURE_INTAKE.md`: how prompts become tiny, normal, or high-risk work.
- `ARCHITECTURE.md`: architecture discovery and boundary rules.
- `TEST_MATRIX.md`: legacy proof map; current proof status is queried with
  `scripts/bin/harness-cli query matrix`.
- `HARNESS_BACKLOG.md`: legacy improvement list; current improvement records
  are stored with `scripts/bin/harness-cli backlog`.
- `GLOSSARY.md`: shared terms.

## Folders

- `product/`: current product truth, including detailed architecture, features,
  use cases, source hierarchy, and implementation surfaces.
- `stories/`: feature packets and backlog.
- `decisions/`: durable decisions and tradeoffs.
- `demo/`: concrete walkthroughs that show how the harness transforms input
  into agent-ready work.
- `templates/`: reusable spec-intake, story, plan, decision, and validation
  formats.

## Current State

ProCon has an implemented web/API/worker codebase with product documentation,
Harness intake, trace records, and validation matrix support. Use
`docs/product/README.md` as the product index, `docs/ARCHITECTURE.md` for
boundary rules, and `scripts/bin/harness-cli query matrix` for current proof
status.
