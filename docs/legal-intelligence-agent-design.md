# ProCon Legal Intelligence Agent Design

## Purpose

The Legal Intelligence layer turns ProCon from contract extraction into an evidence-backed decision system for managers. It stores contract clauses, playbook deviations, compliance checks, matter briefs, manager questions, agent answers, and every evidence reference used to support an answer.

## Core Modules

### Contract Review

Reviews extracted clauses against a company playbook.

Outputs:
- Clause severity: green, yellow, red
- Deviation from company position
- Recommendation
- Escalation requirement
- Evidence references to clause and playbook

### Compliance Check

Checks proposed project or contract actions against policy and regulation.

Outputs:
- Proceed / proceed with conditions / requires review / blocked
- Risk areas
- Required approvals
- Recommended actions
- Evidence references to policies, clauses, and approvals

### Legal Brief

Creates concise matter briefs for executives and legal operators.

Outputs:
- Matter summary
- Timeline
- Open risks
- Next actions
- Evidence references to contracts, audit logs, clauses, and approvals

### Manager Q&A Agent

Answers manager-level questions from structured ProCon evidence.

Workflow:
1. Classify question intent.
2. Check role and contract access.
3. Retrieve contract, clauses, findings, compliance checks, briefs, approvals, audit logs, playbooks, and policies.
4. Compose short executive answer.
5. Store the question, answer, and evidence references.
6. Write an audit record.

## Evidence Contract

Every answer should include references to one or more source records:
- contract
- contract version
- clause
- policy
- playbook
- audit log
- approval
- milestone
- cost entry
- user note

This makes answers inspectable by senior managers and legal reviewers.

## API Surface

- `POST /api/v1/contracts/:id/legal/clauses`
- `POST /api/v1/contracts/:id/legal/review-findings`
- `POST /api/v1/legal/compliance-checks`
- `POST /api/v1/legal/matter-briefs`
- `POST /api/v1/legal/manager-questions`

## Next Build Steps

1. Add playbook and policy upload/admin routes.
2. Extend AI extraction to emit `clauses`.
3. Add rule-based playbook comparison service.
4. Add frontend screens for legal findings, compliance checks, briefs, and manager Q&A.
5. Replace deterministic answer composition with LLM composition after retrieval, while preserving evidence references and audit logging.
