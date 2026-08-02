import { describe, expect, it } from 'vitest';
import { decideRoute, isPolicyGoverned } from './routing';
import type { RunOutput } from './runs';

function makeOutput(overrides: Partial<RunOutput> = {}): RunOutput {
  return {
    category: 'withdrawal',
    priority: 'medium',
    sentiment: 'neutral',
    short_summary: 'Customer cannot withdraw funds.',
    needs_human_review: false,
    is_information_sufficient: true,
    ...overrides,
  };
}

describe('isPolicyGoverned', () => {
  it('returns true for safelock', () => {
    expect(isPolicyGoverned('safelock')).toBe(true);
  });

  it('returns true for safelock_early_withdrawal', () => {
    expect(isPolicyGoverned('safelock_early_withdrawal')).toBe(true);
  });

  it('returns false for non-policy categories', () => {
    expect(isPolicyGoverned('withdrawal')).toBe(false);
    expect(isPolicyGoverned('account_access')).toBe(false);
  });
});

describe('decideRoute', () => {
  it('routes OTP-blocked / account access needing human review to escalate_human', () => {
    expect(
      decideRoute(
        makeOutput({
          category: 'account_access',
          needs_human_review: true,
          is_information_sufficient: true,
        })
      )
    ).toBe('escalate_human');
  });

  it('routes vague withdrawal to clarify', () => {
    expect(
      decideRoute(
        makeOutput({
          category: 'withdrawal',
          is_information_sufficient: false,
        })
      )
    ).toBe('clarify');
  });

  it('routes safelock with sufficient detail to policy_answer', () => {
    expect(
      decideRoute(
        makeOutput({
          category: 'safelock',
          is_information_sufficient: true,
        })
      )
    ).toBe('policy_answer');
  });

  it('routes safelock_early_withdrawal with sufficient detail to policy_answer', () => {
    expect(
      decideRoute(
        makeOutput({
          category: 'safelock_early_withdrawal',
          is_information_sufficient: true,
        })
      )
    ).toBe('policy_answer');
  });

  it('routes a clear, non-sensitive ticket to auto_resolve', () => {
    expect(
      decideRoute(
        makeOutput({
          category: 'app_issue',
          is_information_sufficient: true,
        })
      )
    ).toBe('auto_resolve');
  });

  it('escalates fraud-related tickets even when vague (safety beats clarify)', () => {
    expect(
      decideRoute(
        makeOutput({
          category: 'unauthorized_debit',
          needs_human_review: true,
          is_information_sufficient: false,
        })
      )
    ).toBe('escalate_human');
  });

  it('escalates safelock when human review is required (safety beats policy)', () => {
    expect(
      decideRoute(
        makeOutput({
          category: 'safelock',
          needs_human_review: true,
          is_information_sufficient: true,
        })
      )
    ).toBe('escalate_human');
  });

  it('routes vague safelock to policy_answer (policy beats clarify)', () => {
    expect(
      decideRoute(
        makeOutput({
          category: 'safelock',
          is_information_sufficient: false,
        })
      )
    ).toBe('policy_answer');
  });
});
