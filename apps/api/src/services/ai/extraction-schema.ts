import { z } from 'zod';
import type { ExtractionResult } from '@tar/shared';

const confidenceSchema = z.number().min(0).max(1);

const ExtractedMilestoneSchema = z.object({
  title: z.string(),
  description: z.string(),
  type: z.enum(['completion', 'payment_trigger', 'inspection', 'handover', 'penalty_threshold']),
  due_date: z.string().nullable(),
  relative_date_expression: z.string().nullable(),
  confidence: confidenceSchema,
  source_clause: z.string(),
});

const ExtractedObligationSchema = z.object({
  party: z.string(),
  description: z.string(),
  deadline: z.string().nullable(),
  confidence: confidenceSchema,
});

const ExtractedPenaltySchema = z.object({
  trigger: z.string(),
  amount_or_rate: z.string(),
  cap: z.string().nullable(),
  confidence: confidenceSchema,
});

const ExtractedPaymentTriggerSchema = z.object({
  description: z.string(),
  amount_or_percentage: z.string(),
  confidence: confidenceSchema,
});

const ExtractedKeyDateSchema = z.object({
  label: z.string(),
  date: z.string().nullable(),
  relative_expression: z.string().nullable(),
  confidence: confidenceSchema,
});

const ExtractedEquipmentItemSchema = z.object({
  item_no: z.string(),
  equipment_tag_no: z.string(),
  equipment_description: z.string(),
  manufacturer: z.string().nullable(),
  model_no: z.string().nullable(),
  serial_no: z.string().nullable(),
  quantity: z.string(),
  unit: z.string(),
  location: z.string().nullable(),
  remarks: z.string().nullable(),
  confidence: confidenceSchema,
  source_clause: z.string(),
});

export const ExtractionChunkResultSchema = z.object({
  milestones: z.array(ExtractedMilestoneSchema),
  obligations: z.array(ExtractedObligationSchema),
  penalty_clauses: z.array(ExtractedPenaltySchema),
  payment_triggers: z.array(ExtractedPaymentTriggerSchema),
  key_dates: z.array(ExtractedKeyDateSchema),
  equipment_list: z.array(ExtractedEquipmentItemSchema),
});

export type ExtractionChunkResult = Omit<ExtractionResult, 'chunks_processed' | 'low_confidence_count'>;

export function mergeExtractionResults(
  results: Partial<ExtractionChunkResult>[],
  chunksProcessed: number,
): ExtractionResult {
  const merged = {
    milestones: results.flatMap((r) => r.milestones ?? []),
    obligations: results.flatMap((r) => r.obligations ?? []),
    penalty_clauses: results.flatMap((r) => r.penalty_clauses ?? []),
    payment_triggers: results.flatMap((r) => r.payment_triggers ?? []),
    key_dates: results.flatMap((r) => r.key_dates ?? []),
    equipment_list: results.flatMap((r) => r.equipment_list ?? []),
  };

  return {
    ...merged,
    chunks_processed: chunksProcessed,
    low_confidence_count: merged.milestones.filter((m) => m.confidence < 0.7).length,
  };
}
