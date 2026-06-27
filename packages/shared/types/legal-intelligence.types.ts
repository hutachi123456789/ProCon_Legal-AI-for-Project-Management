export type LegalRiskLevel = 'green' | 'yellow' | 'red';

export type LegalSourceType =
  | 'contract'
  | 'contract_version'
  | 'clause'
  | 'policy'
  | 'playbook'
  | 'audit_log'
  | 'approval'
  | 'milestone'
  | 'cost_entry'
  | 'user_note';

export type LegalBriefType = 'daily' | 'topic' | 'incident' | 'matter';

export type ComplianceStatus =
  | 'proceed'
  | 'proceed_with_conditions'
  | 'requires_review'
  | 'blocked';

export interface ContractClauseExtractionDto {
  id: string;
  contractId: string;
  contractVersionId: string | null;
  clauseType: string;
  title: string;
  summary: string;
  fullText: string;
  sourceClause: string;
  pageNumbers: number[];
  riskLevel: LegalRiskLevel;
  createsObligation: boolean;
  createsMilestone: boolean;
  confidence: number;
}

export interface ContractReviewFindingDto {
  id: string;
  contractId: string;
  clauseId: string | null;
  playbookId: string | null;
  severity: LegalRiskLevel;
  finding: string;
  recommendation: string;
  escalationRequired: boolean;
  status: string;
}

export interface ComplianceCheckDto {
  id: string;
  contractId: string | null;
  policyId: string | null;
  proposedAction: string;
  status: ComplianceStatus;
  summary: string;
  riskAreas: unknown[];
  requiredApprovals: unknown[];
  recommendedActions: unknown[];
}

export interface MatterBriefDto {
  id: string;
  contractId: string | null;
  type: LegalBriefType;
  title: string;
  summary: string;
  timeline: unknown[];
  openRisks: unknown[];
  nextActions: unknown[];
}

export interface EvidenceReferenceDto {
  id: string;
  sourceType: LegalSourceType;
  sourceId: string;
  quote: string | null;
  pageNumber: number | null;
  relevanceScore: number;
}

export interface ManagerQuestionDto {
  id: string;
  contractId: string | null;
  question: string;
  intent: string;
  createdAt: string;
}

export interface AgentAnswerDto {
  id: string;
  questionId: string;
  answer: string;
  confidence: number;
  limitations: string | null;
  evidenceReferences: EvidenceReferenceDto[];
  createdAt: string;
}
