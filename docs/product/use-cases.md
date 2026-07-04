# ProCon Use Cases

This document captures the main user and system use cases for ProCon. It is
intended for product planning, implementation review, QA design, and future
agent work.

## Personas

| Persona | Responsibilities | Typical questions |
| --- | --- | --- |
| Project manager | Track delivery, milestones, approvals, and contract health. | What is overdue? What changed? What needs approval? |
| Contract manager | Upload contracts, manage versions, confirm AI extraction, inspect obligations. | What clauses or milestones did the contract create? |
| Procurement user | Track purchasing, contract value, vendors, costs, and commercial status. | What contracts are active and what spend is pending? |
| Legal user | Review risky clauses, deviations, compliance status, and evidence. | What is the legal risk and what source supports it? |
| Compliance approver | Decide whether actions can proceed under company policy. | Is this action allowed, conditional, review-only, or blocked? |
| PMO/manager | View portfolio health, ask questions, and intervene. | Which contracts need attention today? |
| Contractor/user contributor | Update assigned work and provide status where allowed. | What milestones or approvals are assigned to me? |
| Admin | Manage users, organizations, projects, and governance visibility. | Who has access and what activity occurred? |
| Background worker | Parse contracts, recompute RAG health, and enforce SLA checks. | What queued or scheduled work must run now? |

## Use Case Index

| ID | Use case | Primary actor |
| --- | --- | --- |
| UC-01 | Sign in and load user context | Any user |
| UC-02 | Create or update a project workspace | Admin, project manager |
| UC-03 | View command dashboard health | Manager, PMO |
| UC-04 | Create a contract record manually | Contract manager, procurement |
| UC-05 | Upload a contract file | Contract manager, procurement |
| UC-06 | Parse a contract with AI | Contract manager, system worker |
| UC-07 | Review and confirm extracted contract data | Contract manager, PMO |
| UC-08 | Verify a source clause or document location | Legal, contract manager |
| UC-09 | Upload and manage a new contract version | Contract manager, legal |
| UC-10 | Compare contract versions | Legal, contract manager |
| UC-11 | Create or update milestones manually | Project manager |
| UC-12 | Complete a milestone and request approval | Project manager, contractor |
| UC-13 | Approve, reject, or escalate approval requests | Approver, manager, worker |
| UC-14 | Track overdue milestones | Project manager, worker |
| UC-15 | Create and approve cost entries | Procurement, PMO, approver |
| UC-16 | Run legal contract review | Legal user |
| UC-17 | Evaluate compliance for an action | Compliance approver, legal |
| UC-18 | Ask a manager question | Manager, PMO |
| UC-19 | Review legal records and evidence | Legal, manager |
| UC-20 | Review audit trail | Admin, legal, PMO |
| UC-21 | Manage users and organizations | Admin |
| UC-22 | Download contract or version file | Authorized user |
| UC-23 | Recompute RAG health after changes | System worker |
| UC-24 | Enforce approval SLA | System worker |
| UC-25 | Operate future product agents | Product/engineering operator |

## UC-01: Sign In And Load User Context

Primary actor: any user.

Goal: access ProCon with the correct organization, role, and allowed product
surfaces.

Preconditions:

- Clerk identity exists or dev auth is enabled in local environments.
- User record is active in ProCon.

Main flow:

1. User signs in through the web app.
2. Web app obtains auth session context.
3. API receives protected requests under `/api/v1`.
4. Auth middleware resolves the ProCon user.
5. RLS/scoping middleware applies organization context.
6. UI renders dashboards and navigation appropriate to the role.

Exceptions:

- Missing user record: show blocked or setup flow.
- Inactive user: deny product access.
- Missing organization: deny tenant-scoped data access.

Evidence/audit:

- User-facing reads may not always create audit records.
- Mutating actions after sign-in should include user and organization context.

## UC-02: Create Or Update A Project Workspace

Primary actor: admin or project manager.

Goal: create the workspace that groups contracts, milestones, costs, approvals,
and health.

Preconditions:

- User has permission to manage projects.
- Organization context is known.

Main flow:

1. User opens workspace/admin project management.
2. User creates or edits project metadata.
3. API validates fields such as dates, budget, status, and currency.
4. Project is saved with organization ownership.
5. Audit log records the change.
6. Dashboard/project lists reflect the update.

Exceptions:

- Invalid date/budget fields are rejected.
- Cross-organization project access is denied.
- Deleting a project with dependent records should be guarded by API rules.

Implementation surfaces:

- `Project` model.
- `apps/api/src/routes/projects.ts`.
- Workspace and admin project pages.

## UC-03: View Command Dashboard Health

Primary actor: manager or PMO.

Goal: understand current project and contract health.

Preconditions:

- Project exists with related contract/milestone/approval/cost data.
- User can access the project organization.

Main flow:

1. User opens workspace dashboard.
2. Web app calls project dashboard APIs.
3. API returns Red/Amber/Green status, schedule risk, approvals, costs, and
   milestone summaries.
4. User drills into contracts, milestones, approvals, or costs.

Exceptions:

- Empty project shows empty-state dashboard.
- Stale health may require RAG updater to recompute after recent changes.

Evidence/audit:

- Dashboard is a management view; underlying records remain the source of
  truth.

## UC-04: Create A Contract Record Manually

Primary actor: contract manager or procurement user.

Goal: register a contract even before or without file parsing.

Preconditions:

- Project exists.
- User can manage contracts in that project.

Main flow:

1. User opens project contract register.
2. User enters contract metadata.
3. API creates the contract under the project and organization.
4. Contract appears in register and dashboard calculations.
5. Audit log records creation.

Exceptions:

- Missing required project or commercial fields are rejected.
- User from another organization cannot create under the project.

Implementation surfaces:

- `Contract` model.
- Contract register UI.
- Contract create route.

## UC-05: Upload A Contract File

Primary actor: contract manager or procurement user.

Goal: attach the source contract file that ProCon can parse and verify.

Preconditions:

- Contract/project context exists or upload flow can create it.
- File type and size are allowed by API configuration.

Main flow:

1. User selects a PDF/DOCX file.
2. Web app submits multipart upload to the API.
3. API stores the object in Supabase Storage.
4. API creates or updates a `ContractVersion` record.
5. API enqueues parsing if configured by the flow.
6. User sees upload/parse status.

Exceptions:

- Storage failure returns a failed upload response.
- Unsupported file type or oversize file is rejected.
- Parsing may fail after upload; file remains available for manual review.

Evidence/audit:

- File metadata and object key are attached to contract/version.
- Upload should be auditable as contract evidence creation.

## UC-06: Parse A Contract With AI

Primary actor: contract manager initiates; contract parser worker executes.

Goal: extract structured obligations and project controls from contract text.

Preconditions:

- Contract version has an uploaded file.
- AI provider configuration is available.
- Parse job queue is reachable.

Main flow:

1. User starts parsing or upload automatically enqueues parse.
2. API marks extraction status pending/processing.
3. Parser worker extracts text from the file.
4. Worker chunks text if required.
5. Worker calls AI extraction service.
6. Worker validates/stores structured extraction result.
7. Contract version moves to review or failed status.

Exceptions:

- File extraction failure marks parse failed.
- AI provider failure marks parse failed or retries according to worker policy.
- Ambiguous extraction remains reviewable rather than automatically committed.

Implementation surfaces:

- `contract-parser.worker.ts`.
- `apps/api/src/services/ai/*`.
- `ExtractionResult` shared type.
- `ContractVersion.extractionStatus`.

## UC-07: Review And Confirm Extracted Contract Data

Primary actor: contract manager or PMO.

Goal: turn AI-suggested milestones and obligations into accepted operational
records.

Preconditions:

- Contract parse completed with reviewable extraction result.
- User can manage the contract.

Main flow:

1. User opens contract extraction review.
2. UI displays extracted milestones, obligations, dates, payment triggers, and
   confidence/source data.
3. User accepts, edits, or rejects extracted items where supported.
4. User confirms extraction.
5. API creates durable milestones and related records.
6. Audit log records confirmation.

Exceptions:

- Failed extraction can be retried or handled manually.
- Low-confidence items should remain visibly reviewable.

Product rule:

- AI output should not become legal or contractual commitment without human
  review.

## UC-08: Verify A Source Clause Or Document Location

Primary actor: legal user, contract manager, manager.

Goal: inspect the original source behind an extracted item, legal finding, or
manager answer.

Preconditions:

- Contract/version text or file is available.
- Requested source belongs to the accessible organization/project/contract.

Main flow:

1. User selects a source link, citation, clause, or evidence item.
2. Web app requests source text or clause location.
3. API validates access and source scope.
4. UI opens source panel/PDF viewer at the relevant text or page region when
   available.
5. User can compare AI output to the source document.

Exceptions:

- Missing source location shows available text/snippet only.
- Deleted/missing file returns a controlled file access error.

Implementation surfaces:

- `source-panel.tsx`.
- `pdf-viewer.tsx`.
- Contract source and locate-clause routes.
- `EvidenceReference`.

## UC-09: Upload And Manage A New Contract Version

Primary actor: contract manager or legal user.

Goal: preserve contract changes over time.

Preconditions:

- Existing contract record.
- User can manage versions.

Main flow:

1. User uploads a new version file.
2. API stores file and creates a `ContractVersion`.
3. Version can be parsed independently.
4. User lists versions and selects the current version when appropriate.
5. Audit log records version actions.

Exceptions:

- Version file upload can succeed while parsing fails.
- Current-version changes should not delete historical versions.

## UC-10: Compare Contract Versions

Primary actor: legal user or contract manager.

Goal: understand what changed between two contract versions.

Preconditions:

- Two contract versions exist with extracted text or comparable source text.

Main flow:

1. User opens diff viewer.
2. User selects old and new versions.
3. API diff service compares text.
4. UI displays changed sections and summary.
5. User uses changes to decide whether legal, compliance, milestone, or approval
   review is required.

Exceptions:

- Missing extracted text may require parsing first.
- Very large diffs should remain navigable and not block the rest of the
  contract page.

## UC-11: Create Or Update Milestones Manually

Primary actor: project manager.

Goal: maintain operational milestones whether or not they came from AI.

Preconditions:

- Project and optionally contract exist.
- User can manage milestones.

Main flow:

1. User creates or edits milestone.
2. User sets type, due date, value, status, approval requirement, and contract
   link.
3. API validates and saves milestone.
4. RAG health may be recomputed.
5. Audit log records change.

Exceptions:

- Invalid due dates/status transitions are rejected.
- Cross-project contract/milestone links are denied.

## UC-12: Complete A Milestone And Request Approval

Primary actor: project manager or contractor contributor.

Goal: mark work complete and route required approvals.

Preconditions:

- Milestone exists and user can update it.
- Approval requirement is known.

Main flow:

1. User marks milestone complete.
2. API updates milestone status.
3. If approval is required, approval service creates a request.
4. Approver sees pending request.
5. Audit log records milestone completion and approval creation.
6. RAG health updates after status changes.

Exceptions:

- Milestone already waived/complete may reject duplicate completion.
- Missing approver may create escalation or return a controlled error.

## UC-13: Approve, Reject, Or Escalate Approval Requests

Primary actor: approver, manager, or SLA worker.

Goal: make controlled decisions explicit and auditable.

Preconditions:

- Approval request exists.
- Actor is allowed approver or escalation actor.

Main flow:

1. Approver opens pending approvals.
2. Approver reviews request context and evidence.
3. Approver approves or rejects with optional comment.
4. API updates status and linked domain object where required.
5. Audit log records decision.

Escalation flow:

1. SLA checker finds overdue pending approvals.
2. Approval service escalates or expires request.
3. Notifications/audit are created where configured.

Exceptions:

- Unauthorized approver is denied.
- Expired/escalated requests cannot be decided as if still pending unless
  policy allows.

## UC-14: Track Overdue Milestones

Primary actor: project manager or background worker.

Goal: identify missed dates and keep health indicators current.

Preconditions:

- Milestones have due dates and status.

Main flow:

1. User or scheduled process checks milestones.
2. API/worker marks eligible milestones overdue.
3. Dashboard and RAG health reflect overdue state.
4. Manager drills into affected contract/project.

Exceptions:

- Waived or complete milestones should not become overdue.

## UC-15: Create And Approve Cost Entries

Primary actor: procurement, PMO, approver.

Goal: capture cost activity and connect it to budget health.

Preconditions:

- Project exists.
- Contract exists when cost is contract-specific.

Main flow:

1. User creates cost entry with category, amount, currency, date, and contract
   link where applicable.
2. API saves cost entry.
3. Approval is requested if required by policy or workflow.
4. Approved costs contribute to project/contract summaries.
5. RAG health reflects cost pressure.

Exceptions:

- Invalid currency/category is rejected.
- Cross-project cost links are denied.

## UC-16: Run Legal Contract Review

Primary actor: legal user.

Goal: identify legal risk, deviations, fallback positions, and recommended
actions.

Preconditions:

- Contract text or relevant clauses are available.
- Company playbook exists.
- User can access contract/legal workspace.

Main flow:

1. Legal user starts contract review.
2. Service loads contract context and playbook rules.
3. AI/legal service produces findings.
4. Findings are classified green/yellow/red.
5. Findings store clause evidence, recommendations, and escalation needs.
6. User reviews findings and decides next action.

Exceptions:

- Missing source text requires upload/parse first.
- High-risk findings should route to human escalation, not silent acceptance.

## UC-17: Evaluate Compliance For An Action

Primary actor: compliance approver, legal user, or manager.

Goal: decide whether a proposed action can proceed under policy.

Preconditions:

- Policy documents exist.
- Action context is known.
- User can access the contract/project context.

Main flow:

1. User submits or triggers a compliance check.
2. Service loads policy and relevant operational records.
3. Service evaluates risk areas and status.
4. Result is stored as proceed, proceed with conditions, requires review, or
   blocked.
5. Required actions and evidence references are displayed.

Exceptions:

- Missing policy context returns a controlled failure or requires review.
- Blocked decisions must not be converted into automatic approval.

## UC-18: Ask A Manager Question

Primary actor: manager or PMO.

Goal: get an executive answer grounded in ProCon evidence.

Preconditions:

- User can access the relevant project/contract scope.
- Source records exist for the question.

Main flow:

1. User asks a question in legal/manager Q&A.
2. Service classifies question and checks access.
3. Service retrieves relevant contracts, clauses, milestones, approvals, costs,
   audit records, playbooks, and policies.
4. AI composes answer with confidence and citations.
5. Answer and evidence references are stored.
6. User inspects citations if needed.

Exceptions:

- Insufficient evidence should produce a limited-confidence answer.
- Cross-tenant context must never be retrieved.

## UC-19: Review Legal Records And Evidence

Primary actor: legal user or manager.

Goal: inspect prior findings, compliance checks, questions, answers, and
evidence trails.

Preconditions:

- Legal records exist for accessible contracts/projects.

Main flow:

1. User opens legal workspace or contract legal records.
2. API returns findings, checks, questions, answers, and evidence.
3. User reviews status, recommendations, and source references.
4. User follows evidence to source documents or audit records.

Exceptions:

- Missing evidence references should be treated as a quality issue for legal or
  management outputs.

## UC-20: Review Audit Trail

Primary actor: admin, legal user, or PMO.

Goal: understand what changed, who changed it, and when.

Preconditions:

- Audit logs exist.
- User can access the requested scope.

Main flow:

1. User opens audit view or scoped record history.
2. User filters by user, project, contract, milestone, approval, date range, or
   dashboard summary.
3. API returns audit entries.
4. User uses records for governance, investigation, or evidence.

Exceptions:

- Unauthorized audit scope is denied.

## UC-21: Manage Users And Organizations

Primary actor: admin.

Goal: control who can access ProCon and under which organization/role.

Preconditions:

- Admin user is active.

Main flow:

1. Admin opens admin user/organization views.
2. Admin creates, updates, or deactivates users as supported.
3. API stores organization and role changes.
4. Audit log records governance change.

Exceptions:

- Removing access from the last admin should be prevented or require special
  handling.
- Role changes must not be enforced only by frontend checks.

## UC-22: Download Contract Or Version File

Primary actor: authorized user.

Goal: inspect the original uploaded contract file.

Preconditions:

- File key exists for contract/version.
- User can access contract or file route validates the requested key strictly.

Main flow:

1. User clicks file download/open.
2. API validates contract/version identity and storage key prefix.
3. API retrieves file from storage.
4. Browser opens or downloads file.

Exceptions:

- Key that does not belong to the contract/version is denied.
- Missing storage object returns controlled error.

## UC-23: Recompute RAG Health After Changes

Primary actor: RAG updater worker.

Goal: keep Red/Amber/Green health aligned with current operational state.

Preconditions:

- Change occurred to milestone, approval, contract, cost, or related state.
- RAG queue/worker is available.

Main flow:

1. API enqueues or triggers RAG recomputation after relevant changes.
2. Worker loads project/contract state.
3. Worker computes health.
4. Worker stores updated RAG status.
5. Dashboard reflects updated status.

Exceptions:

- Worker failure should not corrupt operational records.
- Stale RAG status should be visible through validation/monitoring where
  practical.

## UC-24: Enforce Approval SLA

Primary actor: SLA checker worker.

Goal: prevent pending approval requests from disappearing into silence.

Preconditions:

- Approval request has due date/SLA metadata.
- SLA worker is running.

Main flow:

1. Worker scans pending approvals.
2. Worker identifies overdue items.
3. Approval service escalates or expires the request.
4. Audit log records escalation/expiry.
5. Dashboard and pending approval views reflect new status.

Exceptions:

- Requests already decided are skipped.
- Missing escalation target should create clear operational signal.

## UC-25: Operate Future Product Agents

Primary actor: product/engineering operator.

Goal: introduce agentic workflows without weakening evidence, approval, or
tenant boundaries.

Preconditions:

- Candidate agent is described in a story packet.
- High-risk review is complete if the agent touches auth, legal/compliance
  verdicts, approvals, audit, evidence, schema, or external providers.

Main flow:

1. Define agent scope, inputs, outputs, and human decision boundary.
2. Map required tools/services and data access.
3. Implement through backend service/worker boundaries.
4. Persist outputs with evidence references.
5. Validate with unit/integration tests and Harness proof.
6. Roll out with monitoring and rollback plan.

Exceptions:

- Agent cannot act across organizations.
- Agent cannot silently approve legal, compliance, or contractual commitments.
- Agent output without evidence should be blocked or marked incomplete.

## Cross-Cutting Acceptance Rules

- Every mutating use case should preserve organization scoping.
- High-trust AI outputs should have evidence references.
- Legal and compliance outcomes remain human-reviewable.
- RAG health is a management indicator, not a replacement for source records.
- Long-running work should run in workers or queues.
- Audit should capture important lifecycle and decision events.

