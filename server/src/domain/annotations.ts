import { z } from 'zod';
import { VALID_TICKET_PRIORITIES } from './tickets';
import { VALID_AI_CATEGORIES, VALID_SENTIMENTS } from './runs';

export const VALID_ANNOTATION_VERDICTS = ['agree', 'disagree'] as const;
export type AnnotationVerdict = (typeof VALID_ANNOTATION_VERDICTS)[number];

// Input accepted when creating/updating a Run Annotation. Every corrected
// ("expected") field is optional; an omitted/null field means "no correction".
export const annotationInputSchema = z.object({
  verdict: z.enum(VALID_ANNOTATION_VERDICTS),
  expected_category: z.enum(VALID_AI_CATEGORIES).nullish(),
  expected_priority: z.enum(VALID_TICKET_PRIORITIES).nullish(),
  expected_sentiment: z.enum(VALID_SENTIMENTS).nullish(),
  expected_needs_human_review: z.boolean().nullish(),
  comment: z.string().trim().min(1).nullish(),
});

export type AnnotationInput = z.infer<typeof annotationInputSchema>;
