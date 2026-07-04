# 0012 Symphony Run Policy For ProCon

Date: 2026-07-03

## Status

Accepted

## Context

Phase 6 of the Harness integration plan adopts Harness Symphony only after
Phases 1-5 are stable. Symphony would run selected stories in isolated
worktrees with copied Harness databases, explicit run contracts, human-reviewed
summaries, and replayed changesets.

ProCon contains legal, compliance, approval, evidence, and multi-org access
logic. Product-agent implementation will include high-risk stories where root DB
confusion, unattended automation, or auto-created pull requests would be unsafe.

## Decision

Adopt this policy before any Symphony pilot run:

- High-risk stories must use the full Symphony worktree path.
- Normal stories default to Symphony worktree runs after the pilot proves stable.
- Tiny stories may use `run <id> --here` only when the story has no high-risk
  flags and no schema, auth, approval, legal, compliance, or evidence changes.
- `single_active_run` remains true until worktree isolation is proven in this
  monorepo.
- Pull request creation mode starts as `ask`; never `auto` during the pilot.
- A human reviewer reads `SUMMARY.md` before merge or sync. For legal,
  compliance, approval, and contractual stories, the reviewer must be the same
  human owner who would approve the product decision.
- Symphony auto mode is out of scope until at least five clean manual runs are
  reviewed and a later decision explicitly enables it.
- Worktree verify commands must account for dependencies. Preferred policy is a
  shared pnpm store plus explicit dependency installation when a worktree lacks
  `node_modules`.
- Database-touching stories must declare whether they use the shared local
  docker-compose PostgreSQL/Redis stack.

## Alternatives Considered

1. Enable Symphony auto mode immediately. Rejected because ProCon contains
   legal/compliance code and high-risk product-agent stories.
2. Allow normal and high-risk stories to run with `--here`. Rejected because it
   weakens the worktree isolation that justifies Symphony.
3. Require CI-like isolated databases for every pilot run. Deferred because the
   local monorepo already depends on docker-compose, and single active run is a
   simpler first constraint.

## Consequences

Positive:

- Product-agent stories get a safer execution path before implementation.
- Human review remains explicit for legal, compliance, approval, and
  contractual decisions.
- Root Harness DB mutation is avoided during isolated runs.

Tradeoffs:

- Symphony adoption depends on the local D: `repository-harness` checkout until
  the required Windows and lifecycle fixes are upstreamed or released.
- Worktree runs may need dependency install time unless a shared pnpm store is
  configured.
- CI green status still requires a real branch push or pull request.

## Follow-Up

- Reuse the D: setup created during Phase 6:
  `D:\Git\codex-harness-symphony\repository-harness` on branch `develop`,
  with Rust homes under `D:\Git\codex-harness-symphony`.
- Reuse the built D: binaries:
  `D:\Git\codex-harness-symphony\target\debug\harness-symphony.exe` and
  `D:\Git\codex-harness-symphony\target\debug\harness-cli.exe`.
- Local D: `repository-harness` fixes used by the successful pilot:
  - `75aa0d3 feat: add Symphony run lifecycle controls`
  - `25ba5fa fix: resolve Windows harness CLI during sync`
  - `654d283 fix: make story changeset apply idempotent`
- `harness-symphony doctor` currently passes in ProCon.
- `US-SYM-001` completed through an isolated worktree run:
  `run_1783127057498639600_13196_0`.
- PR dry-run, local review, changeset sync, and rebuild-from-changesets proof
  are complete. Live GitHub PR creation remains manual because
  `pull_request.create` is intentionally `ask` during the pilot.
