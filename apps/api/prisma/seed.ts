import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // ─── Organisations ──────────────────────────────────────
  const ownerOrg = await prisma.organisation.upsert({
    where: { slug: 'petrovietnam-pmc' },
    update: { name: 'PetroVietnam PMC', type: 'owner' },
    create: {
      name: 'PetroVietnam PMC',
      type: 'owner',
      slug: 'petrovietnam-pmc',
      settings: { approvalSlaHours: 24 },
    },
  });

  const epcOrg = await prisma.organisation.upsert({
    where: { slug: 'abc-epc-contractor' },
    update: { name: 'ABC EPC Contractor', type: 'epc_contractor' },
    create: {
      name: 'ABC EPC Contractor',
      type: 'epc_contractor',
      slug: 'abc-epc-contractor',
    },
  });

  // ─── Users ──────────────────────────────────────────────
  // Helper: find existing user by clerkId OR email (case-insensitive) to avoid unique constraint conflicts
  async function upsertUser(data: { email: string; name: string; role: string; clerkId: string; orgId: string }) {
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { clerkId: data.clerkId },
          { email: { equals: data.email, mode: 'insensitive' } },
        ],
      },
    });

    if (existing) {
      return prisma.user.update({
        where: { id: existing.id },
        data: { email: data.email, name: data.name, role: data.role, orgId: data.orgId, clerkId: data.clerkId },
      });
    }

    return prisma.user.create({ data });
  }

  const tarManager = await upsertUser({
    email: 'tvktarmanager@gmail.com',
    name: 'Procon Manager',
    role: 'tar_manager',
    clerkId: 'user_3B7IGf6P1A8quqRDFO4F5bZaZdy',
    orgId: ownerOrg.id,
  });

  const procurement = await upsertUser({
    email: 'tvkprocurement@gmail.com',
    name: 'Procurement',
    role: 'procurement',
    clerkId: 'user_3B7ILCLNeyrfGBiypchJwRN4jOK',
    orgId: ownerOrg.id,
  });

  const contractor = await upsertUser({
    email: 'tvkcontractor@gmail.com',
    name: 'Contractor',
    role: 'contractor',
    clerkId: 'user_3B7INGMeoT3ih7dilHE7OhYtN22',
    orgId: epcOrg.id,
  });

  const contractReviewPlaybook = {
    reviewRules: [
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
            recommendation: 'Exclude consequential, indirect, special, punitive, and loss-of-profit damages except where Legal approves a narrow carve-out.',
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
    ],
    fallbackPositions: [
      'Manager escalation is required for red findings.',
      'Yellow findings require documented Procurement or Contract Manager acceptance.',
      'Every review answer must preserve clause, playbook, and policy evidence references.',
    ],
  };

  const compliancePolicy = {
    rules: [
      {
        area: 'delegation of authority',
        keywords: ['approve', 'approval', 'change order', 'variation', 'increase', 'value'],
        conditions: [
          {
            keywords: ['before approval', 'without approval', 'retroactive'],
            status: 'blocked',
            reason: 'Execution cannot start before the approval record is complete.',
            requiredApprovals: ['ProCon Manager', 'Legal/Contract Manager'],
            recommendedActions: ['Stop execution and complete delegated approval before field work starts.'],
          },
          {
            keywords: ['change order', 'variation', 'increase', 'value'],
            status: 'requires_review',
            reason: 'Scope or value changes require formal variation review.',
            requiredApprovals: ['ProCon Manager', 'Procurement'],
            recommendedActions: ['Create a variation order, refresh budget impact, and attach approval evidence.'],
          },
        ],
      },
      {
        area: 'payment control',
        keywords: ['advance', 'payment', 'invoice', 'mobilization'],
        conditions: [
          {
            keywords: ['30%', 'advance'],
            status: 'requires_review',
            reason: 'Advance payment above 20% needs bank guarantee and manager approval.',
            requiredApprovals: ['ProCon Manager', 'Finance', 'Procurement'],
            recommendedActions: ['Require an on-demand bank guarantee or reduce the advance payment.'],
          },
        ],
      },
    ],
  };

  const regulatoryPolicy = {
    rules: [
      {
        area: 'anti-bribery and sanctions',
        keywords: ['gift', 'facilitation', 'sanction', 'sanctioned', 'agent', 'consultant'],
        conditions: [
          {
            keywords: ['gift', 'facilitation'],
            status: 'blocked',
            reason: 'Improper payment or gift indicators require compliance hold.',
            requiredApprovals: ['Compliance Officer', 'Legal/Contract Manager'],
            recommendedActions: ['Suspend the action and complete anti-bribery review.'],
          },
          {
            keywords: ['sanction', 'sanctioned'],
            status: 'blocked',
            reason: 'Sanctions exposure must be cleared before contracting or payment.',
            requiredApprovals: ['Compliance Officer', 'Legal/Contract Manager'],
            recommendedActions: ['Run sanctions screening and retain evidence before proceeding.'],
          },
        ],
      },
      {
        area: 'hse and data protection',
        keywords: ['hse', 'safety', 'incident', 'personal data', 'employee data'],
        conditions: [
          {
            keywords: ['incident', 'safety'],
            status: 'requires_review',
            reason: 'Safety-impacting actions require HSE review.',
            requiredApprovals: ['HSE Lead', 'ProCon Manager'],
            recommendedActions: ['Record HSE risk controls and emergency response owner.'],
          },
          {
            keywords: ['personal data', 'employee data'],
            status: 'proceed_with_conditions',
            reason: 'Personal data processing must follow data minimization and access control.',
            requiredApprovals: ['Data Owner'],
            recommendedActions: ['Limit fields, define retention period, and log access rights.'],
          },
        ],
      },
    ],
  };

  // ─── Demo Project ───────────────────────────────────────
  const existingProjects = await prisma.project.findMany({
    where: { ownerOrgId: ownerOrg.id, name: 'Procon 2026 — Refinery Unit 5' },
  });

  let project;
  if (existingProjects.length > 0) {
    project = existingProjects[0];
  } else {
    project = await prisma.project.create({
      data: {
        ownerOrgId: ownerOrg.id,
        name: 'Procon 2026 — Refinery Unit 5',
        tarStartDate: new Date('2026-04-01'),
        tarEndDate: new Date('2026-06-30'),
        totalBudget: 5000000,
        status: 'active',
      },
    });
  }

  const existingContract = await prisma.contract.findFirst({
    where: { projectId: project.id, contractNumber: 'C04-HARBOR-PS1', deletedAt: null },
  });

  const demoContract = existingContract
    ? await prisma.contract.update({
        where: { id: existingContract.id },
        data: {
          contractorOrgId: epcOrg.id,
          type: 'once_off',
          spendingType: 'capex',
          department: 'rotating',
          contractValue: '1850000',
          approvedValue: '1850000',
          startDate: new Date('2026-04-10'),
          endDate: new Date('2026-06-20'),
          status: 'at_risk',
          ragStatus: 'amber',
          fileKey: 'contracts/demo/C04-HARBOR-PS1.pdf',
          fileMimeType: 'application/pdf',
          aiExtractionStatus: 'confirmed',
          aiExtractionData: {
            source: 'seed',
            summary: 'Demo Harbor pump station contract used for legal review and compliance testing.',
          },
        },
      })
    : await prisma.contract.create({
        data: {
          projectId: project.id,
          contractorOrgId: epcOrg.id,
          contractNumber: 'C04-HARBOR-PS1',
          type: 'once_off',
          spendingType: 'capex',
          department: 'rotating',
          contractValue: '1850000',
          approvedValue: '1850000',
          startDate: new Date('2026-04-10'),
          endDate: new Date('2026-06-20'),
          status: 'at_risk',
          ragStatus: 'amber',
          fileKey: 'contracts/demo/C04-HARBOR-PS1.pdf',
          fileMimeType: 'application/pdf',
          aiExtractionStatus: 'confirmed',
          aiExtractionData: {
            source: 'seed',
            summary: 'Demo Harbor pump station contract used for legal review and compliance testing.',
          },
        },
      });

  const existingVersion = await prisma.contractVersion.findFirst({
    where: { contractId: demoContract.id, versionNumber: 1 },
  });

  const demoVersion = existingVersion
    ? await prisma.contractVersion.update({
        where: { id: existingVersion.id },
        data: {
          fileKey: 'contracts/demo/C04-HARBOR-PS1.pdf',
          fileMimeType: 'application/pdf',
          changeNote: 'Seeded legal intelligence test version',
          uploadedById: tarManager.id,
          aiExtractionStatus: 'confirmed',
          aiExtractionData: { source: 'seed' },
        },
      })
    : await prisma.contractVersion.create({
        data: {
          contractId: demoContract.id,
          versionNumber: 1,
          fileKey: 'contracts/demo/C04-HARBOR-PS1.pdf',
          fileMimeType: 'application/pdf',
          changeNote: 'Seeded legal intelligence test version',
          uploadedById: tarManager.id,
          aiExtractionStatus: 'confirmed',
          aiExtractionData: { source: 'seed' },
        },
      });

  async function upsertPlaybook() {
    const existing = await (prisma as any).companyPlaybook.findFirst({
      where: { orgId: ownerOrg.id, name: 'ProCon Contract Review Playbook' },
    });
    const data = {
      orgId: ownerOrg.id,
      name: 'ProCon Contract Review Playbook',
      description: 'Company fallback positions for AI-assisted clause review.',
      version: '1.0',
      content: contractReviewPlaybook,
      isActive: true,
    };
    return existing
      ? (prisma as any).companyPlaybook.update({ where: { id: existing.id }, data })
      : (prisma as any).companyPlaybook.create({ data });
  }

  async function upsertPolicy(title: string, category: string, content: Record<string, unknown>) {
    const existing = await (prisma as any).policyDocument.findFirst({
      where: { orgId: ownerOrg.id, title },
    });
    const data = {
      orgId: ownerOrg.id,
      title,
      category,
      jurisdiction: 'Vietnam / Petrochemical project controls',
      content,
      isActive: true,
    };
    return existing
      ? (prisma as any).policyDocument.update({ where: { id: existing.id }, data })
      : (prisma as any).policyDocument.create({ data });
  }

  const playbook = await upsertPlaybook();
  const authorityPolicy = await upsertPolicy('Delegation of Authority and Approval Policy', 'approval_controls', compliancePolicy);
  const regulationPolicy = await upsertPolicy('Regulatory, HSE, Anti-Bribery and Data Protection Policy', 'regulatory_controls', regulatoryPolicy);

  async function upsertClause(data: {
    clauseType: string;
    title: string;
    summary: string;
    fullText: string;
    sourceClause: string;
    pageNumbers: number[];
    riskLevel: 'green' | 'yellow' | 'red';
    createsObligation?: boolean;
    createsMilestone?: boolean;
    confidence: number;
  }) {
    const existing = await (prisma as any).contractClauseExtraction.findFirst({
      where: { contractId: demoContract.id, title: data.title },
    });
    const payload = {
      contractId: demoContract.id,
      contractVersionId: demoVersion.id,
      metadata: { source: 'seed', playbookId: playbook.id },
      createsObligation: false,
      createsMilestone: false,
      ...data,
    };
    return existing
      ? (prisma as any).contractClauseExtraction.update({ where: { id: existing.id }, data: payload })
      : (prisma as any).contractClauseExtraction.create({ data: payload });
  }

  await upsertClause({
    clauseType: 'liability',
    title: 'Unlimited liability and consequential damages',
    summary: 'Contractor accepts unlimited liability, including consequential damages, for delay and performance failures.',
    fullText: 'The Contractor shall bear unlimited liability for all losses, including consequential damages, indirect loss, loss of profit, and any delay cost arising from performance failures.',
    sourceClause: 'Clause 18.2: The Contractor shall bear unlimited liability for all losses, including consequential damages, indirect loss, loss of profit, and any delay cost arising from performance failures.',
    pageNumbers: [14],
    riskLevel: 'red',
    confidence: 0.91,
  });

  await upsertClause({
    clauseType: 'payment',
    title: 'Advance payment above threshold',
    summary: 'Contract allows a 30% advance payment before verified milestone completion.',
    fullText: 'Employer shall pay a 30% advance payment within 10 days of invoice receipt. No bank guarantee is required for mobilization advance.',
    sourceClause: 'Clause 7.1: Employer shall pay a 30% advance payment within 10 days of invoice receipt. No bank guarantee is required for mobilization advance.',
    pageNumbers: [8],
    riskLevel: 'red',
    createsMilestone: true,
    confidence: 0.89,
  });

  await upsertClause({
    clauseType: 'force_majeure',
    title: 'Fourteen-day force majeure notice',
    summary: 'Force majeure notice period is 14 days, longer than company standard.',
    fullText: 'A party affected by force majeure must notify the other party within 14 days after becoming aware of the event and shall use reasonable efforts to mitigate delay.',
    sourceClause: 'Clause 22.4: A party affected by force majeure must notify the other party within 14 days after becoming aware of the event and shall use reasonable efforts to mitigate delay.',
    pageNumbers: [20],
    riskLevel: 'yellow',
    confidence: 0.87,
  });

  await upsertClause({
    clauseType: 'audit',
    title: 'Audit access with reasonable notice',
    summary: 'Company may audit records with reasonable notice, but urgent access rights are not explicit.',
    fullText: 'Employer may audit project records during normal business hours on reasonable notice. Contractor shall retain records for seven years.',
    sourceClause: 'Clause 25.1: Employer may audit project records during normal business hours on reasonable notice. Contractor shall retain records for seven years.',
    pageNumbers: [23],
    riskLevel: 'yellow',
    createsObligation: true,
    confidence: 0.84,
  });

  // ─── Summary ────────────────────────────────────────────
  console.log('Seed data created:');
  console.log(`  Owner Org:      ${ownerOrg.id} (${ownerOrg.name})`);
  console.log(`  EPC Org:        ${epcOrg.id} (${epcOrg.name})`);
  console.log(`  TAR Manager:    ${tarManager.id} (${tarManager.email})`);
  console.log(`  Procurement:    ${procurement.id} (${procurement.email})`);
  console.log(`  Contractor:     ${contractor.id} (${contractor.email})`);
  console.log(`  Project:        ${project.id} (${project.name})`);
  console.log(`  Demo Contract:  ${demoContract.id} (${demoContract.contractNumber})`);
  console.log(`  Legal Playbook: ${playbook.id} (${playbook.name})`);
  console.log(`  Policies:       ${authorityPolicy.id}, ${regulationPolicy.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
