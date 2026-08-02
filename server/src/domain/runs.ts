import { z } from 'zod';
import { VALID_TICKET_PRIORITIES } from './tickets';

export const VALID_RUN_STATUSES = ['succeeded', 'failed'] as const;
export type RunStatus = (typeof VALID_RUN_STATUSES)[number];

export const VALID_SENTIMENTS = ['positive', 'negative', 'neutral'] as const;
export type Sentiment = (typeof VALID_SENTIMENTS)[number];

// The categories the AI is allowed to choose from. Mirrors the initial rows in
// the `categories` reference table so a Run can only suggest a known category.
export const VALID_AI_CATEGORIES = [
  'withdrawal',
  'transfer_deposit',
  'account_access',
  'safelock',
  'account_settings',
  'unauthorized_debit',
  'target_savings',
  'app_issue',
  'safelock_early_withdrawal',
  'other',
] as const;

// Single source of truth for the AI's structured output. Drives OpenAI's strict
// structured-output `response_format` (via zodResponseFormat) AND runtime parsing.
export const runOutputSchema = z.object({
  category: z.enum(VALID_AI_CATEGORIES),
  priority: z.enum(VALID_TICKET_PRIORITIES),
  sentiment: z.enum(VALID_SENTIMENTS),
  short_summary: z.string(),
  needs_human_review: z.boolean(),
  is_information_sufficient: z.boolean(),  // enough to act on, or too vague?
});

export type RunOutput = z.infer<typeof runOutputSchema>;
