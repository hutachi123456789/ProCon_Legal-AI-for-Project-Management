import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import { chunkText } from './chunker';
import {
  ExtractionChunkResultSchema,
  mergeExtractionResults,
  type ExtractionChunkResult,
} from './extraction-schema';
import { EXTRACTION_SYSTEM_PROMPT, buildUserPrompt } from './prompts';
import type { ExtractionResult } from '@tar/shared';

const model = process.env.OPENAI_MODEL ?? 'gpt-5.5';
const maxOutputTokens = Number.parseInt(process.env.OPENAI_MAX_OUTPUT_TOKENS ?? '4096', 10);

export async function extractContractData(rawText: string): Promise<ExtractionResult> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not set in environment variables');
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const chunks = chunkText(rawText);
  const allResults: Partial<ExtractionChunkResult>[] = [];

  console.log(`[openai] Extracting with model: ${model}, chunks: ${chunks.length}`);

  for (const chunk of chunks) {
    try {
      const response = await client.responses.parse({
        model,
        instructions: EXTRACTION_SYSTEM_PROMPT,
        input: buildUserPrompt(chunk.text, chunk.index, chunks.length),
        max_output_tokens: Number.isFinite(maxOutputTokens) ? maxOutputTokens : 4096,
        text: {
          format: zodTextFormat(ExtractionChunkResultSchema as any, 'contract_extraction'),
        },
      });

      if (!response.output_parsed) {
        console.warn(`[openai] Empty structured output for chunk ${chunk.index}`);
        continue;
      }

      const parsed = ExtractionChunkResultSchema.parse(response.output_parsed) as ExtractionChunkResult;
      allResults.push(parsed);
      console.log(`[openai] Chunk ${chunk.index + 1}/${chunks.length} parsed successfully`);
    } catch (err) {
      console.error(`[openai] Failed to process chunk ${chunk.index}:`, err);
    }
  }

  return mergeExtractionResults(allResults, chunks.length);
}
