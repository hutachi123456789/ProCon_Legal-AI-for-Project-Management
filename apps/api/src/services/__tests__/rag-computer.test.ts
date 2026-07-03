import { describe, expect, it } from 'vitest';

import { computeContractRag, computeContractStatus } from '../rag-computer';

type NumericValue = number | string | { toNumber(): number };

interface TestContract {
  milestones: Array<{
    status: string;
    dueDate: Date;
  }>;
  costEntries: Array<{
    amount: NumericValue;
  }>;
  contractValue: NumericValue;
  status: string;
  aiExtractionStatus: string;
}

const dayMs = 24 * 60 * 60 * 1000;

function dateFromNow(days: number): Date {
  return new Date(Date.now() + days * dayMs);
}

function money(value: number): { toNumber(): number } {
  return { toNumber: () => value };
}

function contract(overrides: Partial<TestContract> = {}): TestContract {
  return {
    milestones: [{ status: 'in_progress', dueDate: dateFromNow(10) }],
    costEntries: [{ amount: 200 }],
    contractValue: 1000,
    status: 'active',
    aiExtractionStatus: 'pending',
    ...overrides,
  };
}

describe('computeContractRag', () => {
  it('returns green when milestones and spend are healthy', () => {
    expect(computeContractRag(contract())).toBe('green');
  });

  it('returns red when any active milestone is overdue', () => {
    expect(
      computeContractRag(
        contract({
          milestones: [{ status: 'in_progress', dueDate: dateFromNow(-1) }],
        }),
      ),
    ).toBe('red');
  });

  it('returns red when spend exceeds contract value', () => {
    expect(
      computeContractRag(
        contract({
          costEntries: [{ amount: money(1100) }],
          contractValue: money(1000),
        }),
      ),
    ).toBe('red');
  });

  it('returns amber when spend is above 80 percent', () => {
    expect(
      computeContractRag(
        contract({
          costEntries: [{ amount: '850' }],
          contractValue: '1000',
        }),
      ),
    ).toBe('amber');
  });

  it('returns amber when an active milestone is due within three days', () => {
    expect(
      computeContractRag(
        contract({
          milestones: [{ status: 'in_progress', dueDate: dateFromNow(2) }],
        }),
      ),
    ).toBe('amber');
  });
});

describe('computeContractStatus', () => {
  it('preserves manual disputed and complete statuses', () => {
    expect(computeContractStatus(contract({ status: 'disputed' }))).toBe('disputed');
    expect(computeContractStatus(contract({ status: 'complete' }))).toBe('complete');
  });

  it('marks contracts complete when every milestone is complete or waived', () => {
    expect(
      computeContractStatus(
        contract({
          milestones: [
            { status: 'complete', dueDate: dateFromNow(-1) },
            { status: 'waived', dueDate: dateFromNow(1) },
          ],
        }),
      ),
    ).toBe('complete');
  });

  it('escalates active contracts to at_risk when RAG is red', () => {
    expect(computeContractStatus(contract({ status: 'active' }), 'red')).toBe('at_risk');
  });

  it('does not automatically downgrade an at_risk contract', () => {
    expect(computeContractStatus(contract({ status: 'at_risk' }), 'green')).toBe('at_risk');
  });

  it('activates draft contracts when extraction is confirmed', () => {
    expect(
      computeContractStatus(
        contract({
          milestones: [],
          status: 'draft',
          aiExtractionStatus: 'confirmed',
        }),
      ),
    ).toBe('active');
  });
});
