import { z } from 'zod';

export const VALID_JUDGE_STATUSES = ['succeeded', 'failed'] as const;
export type JudgeStatus = (typeof VALID_JUDGE_STATUSES)[number];

// Stored in judge_results.verdict (judge_verdict enum). Kept as pass/fail for
// storage compatibility, but the semantics are now PINNED and unambiguous:
//   pass = the ticket NEEDS human review
//   fail = the ticket does NOT need human review
export const VALID_JUDGE_VERDICTS = ['pass', 'fail'] as const;
export type JudgeVerdict = (typeof VALID_JUDGE_VERDICTS)[number];

export function verdictFromNeedsReview(needsHumanReview: boolean): JudgeVerdict {
  return needsHumanReview ? 'pass' : 'fail';
}

// What the judge MODEL returns. Independent classifier: it decides from the
// ticket text ALONE (never shown the triage model's decision, to avoid anchoring
// bias). Reasoning FIRST so the model thinks before it commits to the boolean.
export const judgeOutputSchema = z.object({
  reasoning: z.string(),
  needs_human_review: z.boolean(),
});

export type JudgeOutput = z.infer<typeof judgeOutputSchema>;
