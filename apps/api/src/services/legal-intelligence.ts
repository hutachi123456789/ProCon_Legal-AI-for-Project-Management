import { prisma } from '../lib/prisma';
import { logAudit } from './audit';

type EvidenceInput = {
  sourceType: string;
  sourceId: string;
  quote?: string | null;
  pageNumber?: number | null;
  relevanceScore?: number;
  clauseId?: string | null;
  findingId?: string | null;
  complianceCheckId?: string | null;
  matterBriefId?: string | null;
  playbookId?: string | null;
  policyId?: string | null;
};

type AskManagerQuestionInput = {
  orgId: string;
  userId: string;
  userRole: string;
  question: string;
  contractId?: string | null;
};

type ContractReviewInput = {
  orgId: string;
  contractId: string;
  requestedByUserId: string;
};

type ComplianceEvaluationInput = {
  orgId: string;
  userId: string;
  contractId?: string | null;
  policyId?: string | null;
  proposedAction: string;
};

const executiveRoles = new Set(['tar_manager', 'contract_manager', 'pmo', 'procurement']);

export function classifyManagerIntent(question: string): string {
  const q = question.toLowerCase();
  if (q.includes('why') && (q.includes('red') || q.includes('risk'))) return 'risk_explanation';
  if (q.includes('approve') || q.includes('approval')) return 'approval_status';
  if (q.includes('policy') || q.includes('comply') || q.includes('violate')) return 'policy_compliance';
  if (q.includes('brief') || q.includes('summary') || q.includes('happened')) return 'matter_brief';
  if (q.includes('clause') || q.includes('liability') || q.includes('termination')) return 'clause_lookup';
  return 'general_contract_question';
}

export async function createClauseExtraction(data: Record<string, any>) {
  return (prisma as any).contractClauseExtraction.create({ data });
}

export async function createContractReviewFinding(data: Record<string, any>) {
  return (prisma as any).contractReviewFinding.create({ data });
}

export async function createComplianceCheck(data: Record<string, any>) {
  return (prisma as any).complianceCheck.create({ data });
}

export async function createMatterBrief(data: Record<string, any>) {
  return (prisma as any).matterBrief.create({ data });
}

export async function listCompanyPlaybooks(orgId: string) {
  return (prisma as any).companyPlaybook.findMany({
    where: { orgId, isActive: true },
    orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }],
  });
}

export async function listPolicyDocuments(orgId: string) {
  return (prisma as any).policyDocument.findMany({
    where: { orgId, isActive: true },
    orderBy: [{ category: 'asc' }, { title: 'asc' }],
  });
}

export async function getContractLegalRecords(contractId: string) {
  const [clauses, findings, complianceChecks, matterBriefs, questions] = await Promise.all([
    (prisma as any).contractClauseExtraction.findMany({
      where: { contractId },
      orderBy: [{ riskLevel: 'desc' }, { createdAt: 'desc' }],
    }),
    (prisma as any).contractReviewFinding.findMany({
      where: { contractId },
      include: { clause: true, playbook: { select: { id: true, name: true, version: true } } },
      orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
    }),
    (prisma as any).complianceCheck.findMany({
      where: { contractId },
      include: { policy: { select: { id: true, title: true, category: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    (prisma as any).matterBrief.findMany({
      where: { contractId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    (prisma as any).managerQuestion.findMany({
      where: { contractId },
      include: { answers: { include: { evidenceReferences: true }, orderBy: { createdAt: 'desc' }, take: 1 } },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  return { clauses, findings, complianceChecks, matterBriefs, questions };
}

export async function runContractReview(input: ContractReviewInput) {
  const [contract, playbook, clauses] = await Promise.all([
    prisma.contract.findUnique({
      where: { id: input.contractId },
      include: {
        project: { select: { ownerOrgId: true, name: true } },
        contractorOrg: { select: { name: true } },
      },
    }),
    (prisma as any).companyPlaybook.findFirst({
      where: { orgId: input.orgId, isActive: true },
      orderBy: { updatedAt: 'desc' },
    }),
    (prisma as any).contractClauseExtraction.findMany({
      where: { contractId: input.contractId },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  if (!contract) {
    throw new Error('Contract not found');
  }

  if (!playbook) {
    throw new Error('No active company playbook is configured');
  }

  if (clauses.length === 0) {
    throw new Error('No clause extractions are available for this contract');
  }

  await (prisma as any).contractReviewFinding.deleteMany({
    where: {
      contractId: input.contractId,
      metadata: { path: ['source'], equals: 'procon_legal_playbook' },
    },
  });

  const findingsToCreate = buildReviewFindings(clauses, playbook);
  const findings = findingsToCreate.length > 0
    ? await (prisma as any).contractReviewFinding.createManyAndReturn({
        data: findingsToCreate.map((finding) => ({
          ...finding,
          contractId: input.contractId,
          playbookId: playbook.id,
          status: 'open',
          metadata: {
            ...(finding.metadata ?? {}),
            source: 'procon_legal_playbook',
            playbookVersion: playbook.version,
            generatedAt: new Date().toISOString(),
          },
        })),
      })
    : [];

  await logAudit({
    userId: input.requestedByUserId,
    action: 'CREATE',
    entityType: 'contract_review',
    entityId: input.contractId,
    changes: {
      playbookId: playbook.id,
      clauseCount: clauses.length,
      findingCount: findings.length,
    },
  });

  return {
    playbook,
    reviewedClauseCount: clauses.length,
    findingCount: findings.length,
    findings,
  };
}

export async function evaluateComplianceCheck(input: ComplianceEvaluationInput) {
  const [policies, contract] = await Promise.all([
    (prisma as any).policyDocument.findMany({
      where: {
        orgId: input.orgId,
        isActive: true,
        ...(input.policyId ? { id: input.policyId } : {}),
      },
      orderBy: [{ category: 'asc' }, { title: 'asc' }],
    }),
    input.contractId
      ? prisma.contract.findUnique({
          where: { id: input.contractId },
          include: { contractorOrg: { select: { name: true } }, project: { select: { name: true } } },
        })
      : null,
  ]);

  if (policies.length === 0) {
    throw new Error('No active policy document is configured');
  }

  const evaluation = buildComplianceEvaluation(input.proposedAction, policies, contract);
  const primaryPolicyId = input.policyId ?? evaluation.primaryPolicyId ?? policies[0].id;

  const check = await createComplianceCheck({
    orgId: input.orgId,
    contractId: input.contractId ?? null,
    policyId: primaryPolicyId,
    requestedByUserId: input.userId,
    proposedAction: input.proposedAction,
    status: evaluation.status,
    summary: evaluation.summary,
    riskAreas: evaluation.riskAreas,
    requiredApprovals: evaluation.requiredApprovals,
    recommendedActions: evaluation.recommendedActions,
  });

  await logAudit({
    userId: input.userId,
    action: 'CREATE',
    entityType: 'compliance_check',
    entityId: check.id,
    changes: {
      status: evaluation.status,
      policyIds: policies.map((policy: any) => policy.id),
      contractId: input.contractId ?? null,
    },
  });

  return { check, policiesUsed: policies, evaluation };
}

export async function answerManagerQuestion(input: AskManagerQuestionInput) {
  if (!executiveRoles.has(input.userRole)) {
    throw new Error('Only manager, PMO, procurement, or contract manager roles can ask executive legal questions');
  }

  const intent = classifyManagerIntent(input.question);
  const question = await (prisma as any).managerQuestion.create({
    data: {
      orgId: input.orgId,
      contractId: input.contractId ?? null,
      askedByUserId: input.userId,
      question: input.question,
      intent,
    },
  });

  const context = await collectQuestionContext(input.orgId, input.contractId ?? null);
  const composed = composeExecutiveAnswer(input.question, intent, context);

  const answer = await (prisma as any).agentAnswer.create({
    data: {
      questionId: question.id,
      answeredByUserId: input.userId,
      answer: composed.answer,
      confidence: composed.confidence,
      limitations: composed.limitations,
    },
  });

  const evidenceReferences = await createEvidenceReferences(answer.id, composed.evidence);

  await logAudit({
    userId: input.userId,
    action: 'CREATE',
    entityType: 'manager_question',
    entityId: question.id,
    changes: {
      intent,
      contractId: input.contractId ?? null,
      evidenceCount: evidenceReferences.length,
    },
  });

  return {
    question,
    answer: {
      ...answer,
      evidenceReferences,
    },
  };
}

function buildReviewFindings(clauses: any[], playbook: any) {
  const findings: Array<Record<string, any>> = [];
  const rules = getReviewRules(playbook.content);

  for (const clause of clauses) {
    const text = `${clause.clauseType} ${clause.title} ${clause.summary} ${clause.fullText} ${clause.sourceClause}`.toLowerCase();
    const applicableRules = rules.filter((rule) => {
      const typeMatches = rule.clauseTypes.some((type) => clause.clauseType.toLowerCase().includes(type));
      const keywordMatches = rule.keywords.some((keyword) => text.includes(keyword));
      return typeMatches || keywordMatches;
    });

    for (const rule of applicableRules) {
      for (const flag of rule.redFlags) {
        if (flag.keywords.every((keyword) => text.includes(keyword))) {
          findings.push(reviewFinding(clause.id, 'red', flag.finding, flag.recommendation, true, rule.id));
        }
      }

      for (const flag of rule.yellowFlags) {
        if (flag.keywords.every((keyword) => text.includes(keyword))) {
          findings.push(reviewFinding(clause.id, 'yellow', flag.finding, flag.recommendation, false, rule.id));
        }
      }
    }
  }

  return dedupeFindings(findings);
}

function getReviewRules(content: any) {
  const configuredRules = Array.isArray(content?.reviewRules) ? content.reviewRules : [];
  if (configuredRules.length > 0) return configuredRules;

  return [
    {
      id: 'liability-cap',
      clauseTypes: ['liability', 'indemnity'],
      keywords: ['liability', 'indemnity', 'damages'],
      redFlags: [
        {
          keywords: ['unlimited'],
          finding: 'Liability language creates uncapped exposure outside the approved playbook position.',
          recommendation: 'Cap aggregate liability at 100% of contract value, with carve-outs only for fraud, wilful misconduct, confidentiality, IP, and regulatory fines.',
        },
        {
          keywords: ['consequential'],
          finding: 'The clause may expose the company to consequential or indirect damages.',
          recommendation: 'Exclude consequential, indirect, special, punitive, and loss-of-profit damages except where the Legal team approves a narrow carve-out.',
        },
      ],
      yellowFlags: [
        {
          keywords: ['sole discretion'],
          finding: 'Discretionary liability language should be tightened before approval.',
          recommendation: 'Replace unilateral discretion with objective standards and documented approval rights.',
        },
      ],
    },
    {
      id: 'payment-control',
      clauseTypes: ['payment', 'advance'],
      keywords: ['payment', 'advance', 'invoice', 'milestone'],
      redFlags: [
        {
          keywords: ['advance', '30%'],
          finding: 'Advance payment exceeds the playbook threshold without clear security.',
          recommendation: 'Reduce advance payment to 20% or require an on-demand bank guarantee before payment release.',
        },
      ],
      yellowFlags: [
        {
          keywords: ['invoice', '10 days'],
          finding: 'Payment cycle is shorter than the preferred verification window.',
          recommendation: 'Use verified milestone completion and a 30-day payment cycle unless Procurement approves the exception.',
        },
      ],
    },
    {
      id: 'force-majeure-control',
      clauseTypes: ['force_majeure', 'force majeure'],
      keywords: ['force majeure', 'excused', 'delay'],
      redFlags: [
        {
          keywords: ['no obligation', 'mitigate'],
          finding: 'Force majeure language may waive mitigation obligations.',
          recommendation: 'Require prompt mitigation, notice, and impact evidence for every force majeure claim.',
        },
      ],
      yellowFlags: [
        {
          keywords: ['14 days'],
          finding: 'Force majeure notice period is longer than the company playbook.',
          recommendation: 'Require written notice within 5 business days and updates every 7 days while the event continues.',
        },
      ],
    },
    {
      id: 'audit-and-compliance',
      clauseTypes: ['audit', 'compliance', 'hse'],
      keywords: ['audit', 'anti-bribery', 'sanctions', 'hse', 'records'],
      redFlags: [
        {
          keywords: ['no audit'],
          finding: 'The contract restricts audit rights needed for compliance assurance.',
          recommendation: 'Restore audit, inspection, records, and regulator access rights for safety, finance, and anti-bribery controls.',
        },
      ],
      yellowFlags: [
        {
          keywords: ['reasonable notice'],
          finding: 'Audit notice language should preserve urgent access rights.',
          recommendation: 'Keep reasonable notice for routine audits, but allow immediate access for HSE incidents, fraud indicators, or regulator requests.',
        },
      ],
    },
  ];
}

function reviewFinding(
  clauseId: string,
  severity: 'yellow' | 'red',
  finding: string,
  recommendation: string,
  escalationRequired: boolean,
  ruleId: string
) {
  return {
    clauseId,
    severity,
    finding,
    recommendation,
    escalationRequired,
    metadata: { ruleId },
  };
}

function dedupeFindings(findings: Array<Record<string, any>>) {
  const seen = new Set<string>();
  return findings.filter((finding) => {
    const key = `${finding.clauseId}:${finding.severity}:${finding.finding}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildComplianceEvaluation(proposedAction: string, policies: any[], contract: any) {
  const action = proposedAction.toLowerCase();
  const riskAreas: Array<Record<string, any>> = [];
  const requiredApprovals: Array<Record<string, any>> = [];
  const recommendedActions: string[] = [];
  let status: 'proceed' | 'proceed_with_conditions' | 'requires_review' | 'blocked' = 'proceed';
  let primaryPolicyId: string | null = null;

  const addRisk = (
    nextStatus: typeof status,
    policy: any,
    area: string,
    reason: string,
    approvals: string[],
    actions: string[]
  ) => {
    primaryPolicyId = primaryPolicyId ?? policy.id;
    status = worstComplianceStatus(status, nextStatus);
    riskAreas.push({ policyId: policy.id, policyTitle: policy.title, area, reason, status: nextStatus });
    requiredApprovals.push(...approvals.map((role) => ({ role, reason: `${area}: ${reason}` })));
    recommendedActions.push(...actions);
  };

  for (const policy of policies) {
    const rules = Array.isArray(policy.content?.rules) ? policy.content.rules : [];
    for (const rule of rules) {
      const keywords = Array.isArray(rule.keywords) ? rule.keywords.map((keyword: string) => keyword.toLowerCase()) : [];
      if (keywords.length === 0 || keywords.some((keyword: string) => action.includes(keyword))) {
        const conditions = Array.isArray(rule.conditions) ? rule.conditions : [];
        const matchedCondition = conditions.find((condition: any) => {
          const conditionKeywords = Array.isArray(condition.keywords)
            ? condition.keywords.map((keyword: string) => keyword.toLowerCase())
            : [];
          return conditionKeywords.length === 0 || conditionKeywords.some((keyword: string) => action.includes(keyword));
        });

        if (matchedCondition) {
          addRisk(
            matchedCondition.status ?? 'requires_review',
            policy,
            rule.area ?? policy.category,
            matchedCondition.reason ?? rule.reason ?? 'Policy condition matched this proposed action.',
            matchedCondition.requiredApprovals ?? rule.requiredApprovals ?? [],
            matchedCondition.recommendedActions ?? rule.recommendedActions ?? []
          );
        }
      }
    }
  }

  if (
    action.includes('without approval') ||
    (action.includes('before') && action.includes('approval')) ||
    action.includes('retroactive')
  ) {
    const policy = policies[0];
    addRisk(
      'blocked',
      policy,
      'approval control',
      'The proposed action bypasses approval sequencing.',
      ['ProCon Manager', 'Legal/Contract Manager'],
      ['Stop execution until the approval record is complete and auditable.']
    );
  }

  if (contract && action.includes('increase') && action.includes('value')) {
    const policy = policies[0];
    addRisk(
      'requires_review',
      policy,
      'contract value change',
      `The action may change value for ${contract.contractNumber}.`,
      ['ProCon Manager', 'Procurement'],
      ['Create a formal variation order and refresh budget/RAG impact before approval.']
    );
  }

  if (riskAreas.length === 0) {
    recommendedActions.push('Proceed with normal approval workflow and retain this compliance check in the audit trail.');
  }

  return {
    status,
    primaryPolicyId,
    riskAreas,
    requiredApprovals: uniqueJsonObjects(requiredApprovals),
    recommendedActions: [...new Set(recommendedActions)],
    summary: summarizeCompliance(status, riskAreas, contract),
  };
}

function worstComplianceStatus(current: string, candidate: string) {
  const rank: Record<string, number> = {
    proceed: 0,
    proceed_with_conditions: 1,
    requires_review: 2,
    blocked: 3,
  };
  return rank[candidate] > rank[current] ? candidate as any : current as any;
}

function uniqueJsonObjects(items: Array<Record<string, any>>) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = JSON.stringify(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function summarizeCompliance(status: string, riskAreas: Array<Record<string, any>>, contract: any) {
  const scope = contract ? ` for ${contract.contractNumber}` : '';
  if (status === 'blocked') {
    return `Blocked${scope}: policy checks found an approval or regulatory control that must be resolved before execution.`;
  }
  if (status === 'requires_review') {
    return `Requires review${scope}: ${riskAreas.length} policy area(s) need manager/legal confirmation before proceeding.`;
  }
  if (status === 'proceed_with_conditions') {
    return `Proceed with conditions${scope}: policy checks allow the action only if listed controls are completed.`;
  }
  return `Proceed${scope}: no blocking policy issue was detected from the active playbook and policy rules.`;
}

async function collectQuestionContext(orgId: string, contractId: string | null) {
  const whereByContract = contractId ? { contractId } : {};

  const [contract, clauses, findings, complianceChecks, matterBriefs, playbooks, policies, auditLogs, approvals] =
    await Promise.all([
      contractId
        ? prisma.contract.findUnique({
            where: { id: contractId },
            include: {
              project: { select: { id: true, name: true, ownerOrgId: true } },
              contractorOrg: { select: { id: true, name: true } },
              milestones: { orderBy: { dueDate: 'asc' }, take: 25 },
              costEntries: { orderBy: { entryDate: 'desc' }, take: 25 },
            },
          })
        : null,
      (prisma as any).contractClauseExtraction.findMany({
        where: whereByContract,
        orderBy: [{ riskLevel: 'desc' }, { createdAt: 'desc' }],
        take: 20,
      }),
      (prisma as any).contractReviewFinding.findMany({
        where: whereByContract,
        orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
        take: 20,
      }),
      (prisma as any).complianceCheck.findMany({
        where: { orgId, ...whereByContract },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      (prisma as any).matterBrief.findMany({
        where: { orgId, ...whereByContract },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      (prisma as any).companyPlaybook.findMany({
        where: { orgId, isActive: true },
        orderBy: { updatedAt: 'desc' },
        take: 3,
      }),
      (prisma as any).policyDocument.findMany({
        where: { orgId, isActive: true },
        orderBy: { updatedAt: 'desc' },
        take: 5,
      }),
      contractId
        ? prisma.auditLog.findMany({
            where: { entityType: 'contract', entityId: contractId },
            orderBy: { createdAt: 'desc' },
            take: 10,
          })
        : [],
      contractId
        ? prisma.approvalRequest.findMany({
            where: {
              milestone: { contractId },
            },
            include: {
              milestone: { select: { id: true, title: true } },
              approver: { select: { id: true, name: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 10,
          })
        : [],
    ]);

  return { contract, clauses, findings, complianceChecks, matterBriefs, playbooks, policies, auditLogs, approvals };
}

function composeExecutiveAnswer(question: string, intent: string, context: any) {
  const evidence: EvidenceInput[] = [];
  const lines: string[] = [];

  if (context.contract) {
    lines.push(`Contract ${context.contract.contractNumber} is currently ${context.contract.status} with RAG ${context.contract.ragStatus}.`);
    evidence.push({
      sourceType: 'contract',
      sourceId: context.contract.id,
      quote: `Contract ${context.contract.contractNumber}: status=${context.contract.status}, rag=${context.contract.ragStatus}`,
      relevanceScore: 1,
    });
  }

  const redFindings = context.findings.filter((f: any) => f.severity === 'red');
  const yellowFindings = context.findings.filter((f: any) => f.severity === 'yellow');
  const riskyClauses = context.clauses.filter((c: any) => c.riskLevel === 'red' || c.riskLevel === 'yellow');
  const overdueApprovals = context.approvals.filter((a: any) => a.status === 'pending' && new Date(a.slaDeadline) < new Date());

  if (intent === 'risk_explanation' || intent === 'general_contract_question') {
    if (redFindings.length > 0) {
      lines.push(`There are ${redFindings.length} red legal review finding(s). Top issue: ${redFindings[0].finding}`);
      evidence.push(findingEvidence(redFindings[0], 0.95));
    }
    if (riskyClauses.length > 0) {
      lines.push(`There are ${riskyClauses.length} risky extracted clause(s). Highest-priority clause: ${riskyClauses[0].title}.`);
      evidence.push(clauseEvidence(riskyClauses[0], 0.9));
    }
    if (overdueApprovals.length > 0) {
      lines.push(`${overdueApprovals.length} approval(s) are overdue, which may require escalation.`);
      evidence.push({
        sourceType: 'approval',
        sourceId: overdueApprovals[0].id,
        quote: `Approval for ${overdueApprovals[0].milestone?.title ?? 'milestone'} is overdue.`,
        relevanceScore: 0.85,
      });
    }
  }

  if (intent === 'policy_compliance' && context.complianceChecks.length > 0) {
    const latest = context.complianceChecks[0];
    lines.push(`Latest compliance check status: ${latest.status}. ${latest.summary}`);
    evidence.push({
      sourceType: 'policy',
      sourceId: latest.policyId ?? latest.id,
      quote: latest.summary,
      complianceCheckId: latest.id,
      policyId: latest.policyId,
      relevanceScore: 0.9,
    });
  }

  if (intent === 'matter_brief' && context.matterBriefs.length > 0) {
    const brief = context.matterBriefs[0];
    lines.push(`Latest matter brief: ${brief.title}. ${brief.summary}`);
    evidence.push({
      sourceType: 'user_note',
      sourceId: brief.id,
      quote: brief.summary,
      matterBriefId: brief.id,
      relevanceScore: 0.85,
    });
  }

  if (intent === 'clause_lookup' && context.clauses.length > 0) {
    const clause = context.clauses[0];
    lines.push(`Most relevant extracted clause: ${clause.title}. ${clause.summary}`);
    evidence.push(clauseEvidence(clause, 0.9));
  }

  if (lines.length === 0) {
    lines.push('I could not find enough structured legal intelligence records to answer this fully yet.');
  }

  if (context.playbooks.length === 0) {
    lines.push('No active company playbook is configured, so playbook-specific deviation analysis is limited.');
  }

  const answer = [
    'Short Answer:',
    lines.join(' '),
    '',
    'Recommended Action:',
    recommendAction(redFindings.length, yellowFindings.length, overdueApprovals.length, context.playbooks.length),
  ].join('\n');

  return {
    answer,
    evidence,
    confidence: evidence.length > 0 ? Math.min(0.95, 0.55 + evidence.length * 0.1) : 0.35,
    limitations: evidence.length > 0 ? null : 'No clause, finding, compliance, or brief evidence records were available for this question.',
  };
}

function recommendAction(redCount: number, yellowCount: number, overdueApprovalCount: number, playbookCount: number): string {
  if (redCount > 0 || overdueApprovalCount > 0) {
    return 'Escalate to the ProCon Manager and Legal/Contract Manager before proceeding.';
  }
  if (yellowCount > 0) {
    return 'Review the yellow findings and confirm whether fallback positions are acceptable.';
  }
  if (playbookCount === 0) {
    return 'Upload or configure the company playbook to improve answer quality.';
  }
  return 'Proceed with normal monitoring and keep evidence records up to date.';
}

function clauseEvidence(clause: any, relevanceScore: number): EvidenceInput {
  return {
    sourceType: 'clause',
    sourceId: clause.id,
    clauseId: clause.id,
    quote: clause.sourceClause || clause.fullText,
    pageNumber: clause.pageNumbers?.[0] ?? null,
    relevanceScore,
  };
}

function findingEvidence(finding: any, relevanceScore: number): EvidenceInput {
  return {
    sourceType: 'clause',
    sourceId: finding.clauseId ?? finding.id,
    findingId: finding.id,
    clauseId: finding.clauseId,
    playbookId: finding.playbookId,
    quote: finding.finding,
    relevanceScore,
  };
}

async function createEvidenceReferences(answerId: string, evidence: EvidenceInput[]) {
  if (evidence.length === 0) return [];

  return (prisma as any).evidenceReference.createManyAndReturn({
    data: evidence.map((item) => ({
      answerId,
      clauseId: item.clauseId ?? null,
      findingId: item.findingId ?? null,
      complianceCheckId: item.complianceCheckId ?? null,
      matterBriefId: item.matterBriefId ?? null,
      playbookId: item.playbookId ?? null,
      policyId: item.policyId ?? null,
      sourceType: item.sourceType,
      sourceId: item.sourceId,
      quote: item.quote ?? null,
      pageNumber: item.pageNumber ?? null,
      relevanceScore: item.relevanceScore ?? 1,
    })),
  });
}
