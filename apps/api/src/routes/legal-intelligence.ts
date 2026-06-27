import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireRole } from '../middleware/auth';
import { verifyContractAccess } from '../middleware/authorization';
import { canAccessContract } from '../services/rbac';
import {
  answerManagerQuestion,
  createClauseExtraction,
  createComplianceCheck,
  createContractReviewFinding,
  createMatterBrief,
  evaluateComplianceCheck,
  getContractLegalRecords,
  listCompanyPlaybooks,
  listPolicyDocuments,
  runContractReview,
} from '../services/legal-intelligence';

const riskLevelSchema = z.enum(['green', 'yellow', 'red']);

const clauseSchema = z.object({
  contractVersionId: z.string().uuid().nullable().optional(),
  clauseType: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  fullText: z.string().min(1),
  sourceClause: z.string().min(1),
  pageNumbers: z.array(z.number().int().positive()).default([]),
  riskLevel: riskLevelSchema.default('green'),
  createsObligation: z.boolean().default(false),
  createsMilestone: z.boolean().default(false),
  confidence: z.number().min(0).max(1),
  metadata: z.record(z.unknown()).default({}),
});

const reviewFindingSchema = z.object({
  clauseId: z.string().uuid().nullable().optional(),
  playbookId: z.string().uuid().nullable().optional(),
  severity: riskLevelSchema,
  finding: z.string().min(1),
  recommendation: z.string().min(1),
  escalationRequired: z.boolean().default(false),
  status: z.string().default('open'),
  metadata: z.record(z.unknown()).default({}),
});

const complianceCheckSchema = z.object({
  contractId: z.string().uuid().nullable().optional(),
  policyId: z.string().uuid().nullable().optional(),
  proposedAction: z.string().min(1),
  status: z.enum(['proceed', 'proceed_with_conditions', 'requires_review', 'blocked']),
  summary: z.string().min(1),
  riskAreas: z.array(z.unknown()).default([]),
  requiredApprovals: z.array(z.unknown()).default([]),
  recommendedActions: z.array(z.unknown()).default([]),
});

const matterBriefSchema = z.object({
  contractId: z.string().uuid().nullable().optional(),
  type: z.enum(['daily', 'topic', 'incident', 'matter']),
  title: z.string().min(1),
  summary: z.string().min(1),
  timeline: z.array(z.unknown()).default([]),
  openRisks: z.array(z.unknown()).default([]),
  nextActions: z.array(z.unknown()).default([]),
});

const managerQuestionSchema = z.object({
  contractId: z.string().uuid().nullable().optional(),
  question: z.string().min(1),
});

const complianceEvaluationSchema = z.object({
  contractId: z.string().uuid().nullable().optional(),
  policyId: z.string().uuid().nullable().optional(),
  proposedAction: z.string().min(1),
});

export async function legalIntelligenceRoutes(app: FastifyInstance) {
  app.get(
    '/legal/playbooks',
    { preHandler: requireRole('tar_manager', 'contract_manager', 'pmo', 'procurement') },
    async (request) => {
      const playbooks = await listCompanyPlaybooks(request.orgId);
      return { data: playbooks };
    }
  );

  app.get(
    '/legal/policies',
    { preHandler: requireRole('tar_manager', 'contract_manager', 'pmo', 'procurement') },
    async (request) => {
      const policies = await listPolicyDocuments(request.orgId);
      return { data: policies };
    }
  );

  app.get(
    '/contracts/:id/legal',
    { preHandler: [verifyContractAccess('id'), requireRole('tar_manager', 'contract_manager', 'pmo', 'procurement')] },
    async (request) => {
      const { id: contractId } = request.params as { id: string };
      const records = await getContractLegalRecords(contractId);
      return { data: records };
    }
  );

  app.post(
    '/contracts/:id/legal/clauses',
    { preHandler: [verifyContractAccess('id'), requireRole('tar_manager', 'contract_manager', 'pmo', 'procurement')] },
    async (request, reply) => {
      const { id: contractId } = request.params as { id: string };
      const body = clauseSchema.parse(request.body);
      const clause = await createClauseExtraction({ ...body, contractId });
      reply.status(201);
      return { data: clause };
    }
  );

  app.post(
    '/contracts/:id/legal/review',
    { preHandler: [verifyContractAccess('id'), requireRole('tar_manager', 'contract_manager', 'pmo', 'procurement')] },
    async (request, reply) => {
      const { id: contractId } = request.params as { id: string };
      const data = await runContractReview({
        orgId: request.orgId,
        contractId,
        requestedByUserId: request.userId,
      });
      reply.status(201);
      return { data };
    }
  );

  app.post(
    '/contracts/:id/legal/review-findings',
    { preHandler: [verifyContractAccess('id'), requireRole('tar_manager', 'contract_manager', 'pmo', 'procurement')] },
    async (request, reply) => {
      const { id: contractId } = request.params as { id: string };
      const body = reviewFindingSchema.parse(request.body);
      const finding = await createContractReviewFinding({ ...body, contractId });
      reply.status(201);
      return { data: finding };
    }
  );

  app.post(
    '/legal/compliance-checks',
    { preHandler: requireRole('tar_manager', 'contract_manager', 'pmo', 'procurement') },
    async (request, reply) => {
      const body = complianceCheckSchema.parse(request.body);

      if (body.contractId) {
        const allowed = await canAccessContract(request.userId, request.orgId, request.userRole, body.contractId);
        if (!allowed) {
          reply.status(403);
          return { error: 'Forbidden - no access to this contract' };
        }
      }

      const check = await createComplianceCheck({
        ...body,
        orgId: request.orgId,
        requestedByUserId: request.userId,
      });
      reply.status(201);
      return { data: check };
    }
  );

  app.post(
    '/legal/compliance-checks/evaluate',
    { preHandler: requireRole('tar_manager', 'contract_manager', 'pmo', 'procurement') },
    async (request, reply) => {
      const body = complianceEvaluationSchema.parse(request.body);

      if (body.contractId) {
        const allowed = await canAccessContract(request.userId, request.orgId, request.userRole, body.contractId);
        if (!allowed) {
          reply.status(403);
          return { error: 'Forbidden - no access to this contract' };
        }
      }

      const data = await evaluateComplianceCheck({
        orgId: request.orgId,
        userId: request.userId,
        contractId: body.contractId,
        policyId: body.policyId,
        proposedAction: body.proposedAction,
      });
      reply.status(201);
      return { data };
    }
  );

  app.post(
    '/legal/matter-briefs',
    { preHandler: requireRole('tar_manager', 'contract_manager', 'pmo', 'procurement') },
    async (request, reply) => {
      const body = matterBriefSchema.parse(request.body);

      if (body.contractId) {
        const allowed = await canAccessContract(request.userId, request.orgId, request.userRole, body.contractId);
        if (!allowed) {
          reply.status(403);
          return { error: 'Forbidden - no access to this contract' };
        }
      }

      const brief = await createMatterBrief({
        ...body,
        orgId: request.orgId,
        requestedByUserId: request.userId,
      });
      reply.status(201);
      return { data: brief };
    }
  );

  app.post(
    '/legal/manager-questions',
    { preHandler: requireRole('tar_manager', 'contract_manager', 'pmo', 'procurement') },
    async (request, reply) => {
      const body = managerQuestionSchema.parse(request.body);

      if (body.contractId) {
        const allowed = await canAccessContract(request.userId, request.orgId, request.userRole, body.contractId);
        if (!allowed) {
          reply.status(403);
          return { error: 'Forbidden - no access to this contract' };
        }
      }

      const data = await answerManagerQuestion({
        orgId: request.orgId,
        userId: request.userId,
        userRole: request.userRole,
        question: body.question,
        contractId: body.contractId,
      });

      reply.status(201);
      return { data };
    }
  );
}
