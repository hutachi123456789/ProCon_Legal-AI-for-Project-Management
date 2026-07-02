import { describe, expect, it } from 'vitest';

import { chunkText } from '../chunker';

const CHARS_PER_TOKEN = 4;
const MAX_TOKENS = 4000;
const OVERLAP_TOKENS = 200;

describe('chunkText', () => {
  it('returns no chunks for empty text', () => {
    expect(chunkText('')).toEqual([]);
  });

  it('keeps short text in a single chunk', () => {
    const shortText = 'This is a short contract.\n\nSection 1: Payment terms are net 30.';

    expect(chunkText(shortText)).toEqual([
      {
        index: 0,
        text: shortText,
        tokenEstimate: Math.ceil(shortText.length / CHARS_PER_TOKEN),
      },
    ]);
  });

  it('splits long text into bounded chunks', () => {
    const chunks = chunkText('A'.repeat(20000));

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].tokenEstimate).toBeLessThanOrEqual(MAX_TOKENS);
  });

  it('preserves overlap between adjacent chunks', () => {
    const chunks = chunkText('A'.repeat(20000));
    const overlapChars = OVERLAP_TOKENS * CHARS_PER_TOKEN;

    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks[0].text.slice(-overlapChars)).toBe(chunks[1].text.slice(0, overlapChars));
  });

  it('prefers paragraph boundary splitting for long paragraph text', () => {
    const sections = Array.from(
      { length: 20 },
      (_, index) => `Section ${index}: ${'X'.repeat(800)}`,
    );

    const chunks = chunkText(sections.join('\n\n'));

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks.slice(0, -1)) {
      expect(chunk.text).toContain('\n\n');
    }
  });

  it('keeps exactly max-sized text in one chunk', () => {
    const maxChars = MAX_TOKENS * CHARS_PER_TOKEN;

    expect(chunkText('B'.repeat(maxChars))).toHaveLength(1);
  });

  it('assigns sequential chunk indexes', () => {
    const chunks = chunkText('C'.repeat(50000));

    chunks.forEach((chunk, index) => {
      expect(chunk.index).toBe(index);
    });
  });
});
