CREATE TYPE "LegalRiskLevel" AS ENUM ('green', 'yellow', 'red');
CREATE TYPE "LegalSourceType" AS ENUM ('contract', 'contract_version', 'clause', 'policy', 'playbook', 'audit_log', 'approval', 'milestone', 'cost_entry', 'user_note');
CREATE TYPE "LegalBriefType" AS ENUM ('daily', 'topic', 'incident', 'matter');
CREATE TYPE "ComplianceStatus" AS ENUM ('proceed', 'proceed_with_conditions', 'requires_review', 'blocked');

CREATE TABLE "company_playbooks" (
  "id" TEXT NOT NULL,
  "org_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "version" TEXT NOT NULL DEFAULT '1.0',
  "content" JSONB NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "company_playbooks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "policy_documents" (
  "id" TEXT NOT NULL,
  "org_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "jurisdiction" TEXT,
  "content" JSONB NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "policy_documents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "contract_clause_extractions" (
  "id" TEXT NOT NULL,
  "contract_id" TEXT NOT NULL,
  "contract_version_id" TEXT,
  "clause_type" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "full_text" TEXT NOT NULL,
  "source_clause" TEXT NOT NULL,
  "page_numbers" INTEGER[] NOT NULL DEFAULT ARRAY[]::INTEGER[],
  "risk_level" "LegalRiskLevel" NOT NULL DEFAULT 'green',
  "creates_obligation" BOOLEAN NOT NULL DEFAULT false,
  "creates_milestone" BOOLEAN NOT NULL DEFAULT false,
  "confidence" DOUBLE PRECISION NOT NULL,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "contract_clause_extractions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "contract_review_findings" (
  "id" TEXT NOT NULL,
  "contract_id" TEXT NOT NULL,
  "clause_id" TEXT,
  "playbook_id" TEXT,
  "severity" "LegalRiskLevel" NOT NULL,
  "finding" TEXT NOT NULL,
  "recommendation" TEXT NOT NULL,
  "escalation_required" BOOLEAN NOT NULL DEFAULT false,
  "status" TEXT NOT NULL DEFAULT 'open',
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "contract_review_findings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "compliance_checks" (
  "id" TEXT NOT NULL,
  "org_id" TEXT NOT NULL,
  "contract_id" TEXT,
  "policy_id" TEXT,
  "requested_by_user_id" TEXT NOT NULL,
  "proposed_action" TEXT NOT NULL,
  "status" "ComplianceStatus" NOT NULL,
  "summary" TEXT NOT NULL,
  "risk_areas" JSONB NOT NULL DEFAULT '[]',
  "required_approvals" JSONB NOT NULL DEFAULT '[]',
  "recommended_actions" JSONB NOT NULL DEFAULT '[]',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "compliance_checks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "matter_briefs" (
  "id" TEXT NOT NULL,
  "org_id" TEXT NOT NULL,
  "contract_id" TEXT,
  "requested_by_user_id" TEXT NOT NULL,
  "type" "LegalBriefType" NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "timeline" JSONB NOT NULL DEFAULT '[]',
  "open_risks" JSONB NOT NULL DEFAULT '[]',
  "next_actions" JSONB NOT NULL DEFAULT '[]',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "matter_briefs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "manager_questions" (
  "id" TEXT NOT NULL,
  "org_id" TEXT NOT NULL,
  "contract_id" TEXT,
  "asked_by_user_id" TEXT NOT NULL,
  "question" TEXT NOT NULL,
  "intent" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "manager_questions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "agent_answers" (
  "id" TEXT NOT NULL,
  "question_id" TEXT NOT NULL,
  "answered_by_user_id" TEXT,
  "answer" TEXT NOT NULL,
  "confidence" DOUBLE PRECISION NOT NULL,
  "limitations" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "agent_answers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "evidence_references" (
  "id" TEXT NOT NULL,
  "answer_id" TEXT,
  "clause_id" TEXT,
  "finding_id" TEXT,
  "compliance_check_id" TEXT,
  "matter_brief_id" TEXT,
  "playbook_id" TEXT,
  "policy_id" TEXT,
  "source_type" "LegalSourceType" NOT NULL,
  "source_id" TEXT NOT NULL,
  "quote" TEXT,
  "page_number" INTEGER,
  "relevance_score" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "evidence_references_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "company_playbooks_org_id_is_active_idx" ON "company_playbooks"("org_id", "is_active");
CREATE INDEX "policy_documents_org_id_category_idx" ON "policy_documents"("org_id", "category");
CREATE INDEX "contract_clause_extractions_contract_id_clause_type_idx" ON "contract_clause_extractions"("contract_id", "clause_type");
CREATE INDEX "contract_clause_extractions_risk_level_idx" ON "contract_clause_extractions"("risk_level");
CREATE INDEX "contract_review_findings_contract_id_severity_idx" ON "contract_review_findings"("contract_id", "severity");
CREATE INDEX "contract_review_findings_status_idx" ON "contract_review_findings"("status");
CREATE INDEX "compliance_checks_org_id_status_idx" ON "compliance_checks"("org_id", "status");
CREATE INDEX "compliance_checks_contract_id_idx" ON "compliance_checks"("contract_id");
CREATE INDEX "matter_briefs_org_id_type_idx" ON "matter_briefs"("org_id", "type");
CREATE INDEX "matter_briefs_contract_id_idx" ON "matter_briefs"("contract_id");
CREATE INDEX "manager_questions_org_id_created_at_idx" ON "manager_questions"("org_id", "created_at");
CREATE INDEX "manager_questions_contract_id_idx" ON "manager_questions"("contract_id");
CREATE INDEX "agent_answers_question_id_idx" ON "agent_answers"("question_id");
CREATE INDEX "evidence_references_source_type_source_id_idx" ON "evidence_references"("source_type", "source_id");
CREATE INDEX "evidence_references_answer_id_idx" ON "evidence_references"("answer_id");

ALTER TABLE "company_playbooks" ADD CONSTRAINT "company_playbooks_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "policy_documents" ADD CONSTRAINT "policy_documents_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "contract_clause_extractions" ADD CONSTRAINT "contract_clause_extractions_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "contract_clause_extractions" ADD CONSTRAINT "contract_clause_extractions_contract_version_id_fkey" FOREIGN KEY ("contract_version_id") REFERENCES "contract_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "contract_review_findings" ADD CONSTRAINT "contract_review_findings_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "contract_review_findings" ADD CONSTRAINT "contract_review_findings_clause_id_fkey" FOREIGN KEY ("clause_id") REFERENCES "contract_clause_extractions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "contract_review_findings" ADD CONSTRAINT "contract_review_findings_playbook_id_fkey" FOREIGN KEY ("playbook_id") REFERENCES "company_playbooks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "compliance_checks" ADD CONSTRAINT "compliance_checks_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "compliance_checks" ADD CONSTRAINT "compliance_checks_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "compliance_checks" ADD CONSTRAINT "compliance_checks_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "policy_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "compliance_checks" ADD CONSTRAINT "compliance_checks_requested_by_user_id_fkey" FOREIGN KEY ("requested_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "matter_briefs" ADD CONSTRAINT "matter_briefs_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "matter_briefs" ADD CONSTRAINT "matter_briefs_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "matter_briefs" ADD CONSTRAINT "matter_briefs_requested_by_user_id_fkey" FOREIGN KEY ("requested_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "manager_questions" ADD CONSTRAINT "manager_questions_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "manager_questions" ADD CONSTRAINT "manager_questions_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "manager_questions" ADD CONSTRAINT "manager_questions_asked_by_user_id_fkey" FOREIGN KEY ("asked_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "agent_answers" ADD CONSTRAINT "agent_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "manager_questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "agent_answers" ADD CONSTRAINT "agent_answers_answered_by_user_id_fkey" FOREIGN KEY ("answered_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "evidence_references" ADD CONSTRAINT "evidence_references_answer_id_fkey" FOREIGN KEY ("answer_id") REFERENCES "agent_answers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "evidence_references" ADD CONSTRAINT "evidence_references_clause_id_fkey" FOREIGN KEY ("clause_id") REFERENCES "contract_clause_extractions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "evidence_references" ADD CONSTRAINT "evidence_references_finding_id_fkey" FOREIGN KEY ("finding_id") REFERENCES "contract_review_findings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "evidence_references" ADD CONSTRAINT "evidence_references_compliance_check_id_fkey" FOREIGN KEY ("compliance_check_id") REFERENCES "compliance_checks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "evidence_references" ADD CONSTRAINT "evidence_references_matter_brief_id_fkey" FOREIGN KEY ("matter_brief_id") REFERENCES "matter_briefs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "evidence_references" ADD CONSTRAINT "evidence_references_playbook_id_fkey" FOREIGN KEY ("playbook_id") REFERENCES "company_playbooks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "evidence_references" ADD CONSTRAINT "evidence_references_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "policy_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
