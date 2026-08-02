import type { RunOutput } from './runs';

export const VALID_ROUTES = [
  'escalate_human',
  'policy_answer',
  'clarify',
  'auto_resolve',
] as const;

export type Route = (typeof VALID_ROUTES)[number];

// Categories with fixed policy answers — no model improvisation. Expand in code,
// not via prompt changes.
const POLICY_CATEGORIES = new Set<RunOutput['category']>(['safelock', 'safelock_early_withdrawal']);

export function isPolicyGoverned(category: RunOutput['category']): boolean {
  return POLICY_CATEGORIES.has(category);
}

// Pure policy: route is computed from model perception signals, never emitted by the LLM.
// Precedence order is intentional and unit-tested.
export function decideRoute(output: RunOutput): Route {
  if (output.needs_human_review) return 'escalate_human';
  if (isPolicyGoverned(output.category)) return 'policy_answer';
  if (!output.is_information_sufficient) return 'clarify';
  return 'auto_resolve';
}
