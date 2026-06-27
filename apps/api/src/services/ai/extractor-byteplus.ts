import OpenAI from 'openai';
import { chunkText } from './chunker';
import { mergeExtractionResults, type ExtractionChunkResult } from './extraction-schema';
import { EXTRACTION_SYSTEM_PROMPT, buildUserPrompt } from './prompts';
import type { ExtractionResult } from '@tar/shared';

const model = process.env.BYTEPLUS_MODEL ?? 'seed-1-6-250915';

export async function extractContractData(rawText: string): Promise<ExtractionResult> {
  if (!process.env.BYTEPLUS_API_KEY) {
    throw new Error('BYTEPLUS_API_KEY is not set in environment variables');
  }

  const client = new OpenAI({
    apiKey: process.env.BYTEPLUS_API_KEY,
    baseURL: 'https://ark.ap-southeast.bytepluses.com/api/v3',
  });
  const chunks = chunkText(rawText);
  const allResults: Partial<ExtractionChunkResult>[] = [];

  console.log(`[byteplus] Extracting with model: ${model}, chunks: ${chunks.length}`);

  for (const chunk of chunks) {
    const response = await client.chat.completions.create({
      model,
      max_tokens: 4096,
      messages: [
        { role: 'system', content: EXTRACTION_SYSTEM_PROMPT },
        {
          role: 'user',
          content: buildUserPrompt(chunk.text, chunk.index, chunks.length),
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (!content) continue;

    try {
      let jsonText = content.trim();
      if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
      }
      const parsed = JSON.parse(jsonText);
      allResults.push(parsed);
    } catch (err) {
      console.error(`[byteplus] Failed to parse chunk ${chunk.index}:`, err);
    }
  }

  return mergeExtractionResults(allResults, chunks.length);
}
