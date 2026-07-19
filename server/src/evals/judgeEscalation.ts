import { zodResponseFormat } from 'openai/helpers/zod';
import type { ChatCompletionCreateParamsNonStreaming } from 'openai/resources/chat/completions';
import { openai } from '../lib/openai';
import { judgeOutputSchema, JudgeVerdict, verdictFromNeedsReview } from '../domain/judge';

// Decoupled from the triage model (OPENAI_MODEL) on purpose: a judge sharing a
// model with the thing it grades risks self-preference bias. Same default cost
// today, but independently upgradeable later.
const JUDGE_MODEL = process.env.JUDGE_MODEL ?? 'gpt-4o-mini';

// Independent classifier: decides needs_human_review from the TICKET ALONE. It is
// deliberately NOT shown the triage model's decision — anchoring the judge to that
// decision biases it toward agreement and makes any comparison meaningless.
const JUDGE_PROMPT = `You decide whether a PiggyVest support TICKET needs human review.

Set needs_human_review = true when the ticket involves:
- lost/missing funds, unauthorized debits, or suspected fraud
- loss of account access or account compromise
- anything legally or financially sensitive, or genuinely ambiguous
Otherwise set it false.

Decide from the TICKET text alone. Do not assume any prior decision exists or was correct.`;

type JudgeTrace = {
  model: string;
  request: unknown;
  response: unknown;
  latencyMs: number;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
};

export type JudgeEscalationResult =
  | (JudgeTrace & { status: 'succeeded'; verdict: JudgeVerdict; reasoning: string; error: null })
  | (JudgeTrace & { status: 'failed'; verdict: null; reasoning: null; error: string });

// Pure judge call: no DB access, no Express. Given a ticket's text ALONE, returns
// an independent needs_human_review decision (stored as a pass/fail verdict where
// pass = needs review). Reusable by both a manual trigger and a future batch/CI
// eval script.
export async function judgeEscalation(ticketBody: string): Promise<JudgeEscalationResult> {
  // `satisfies` (not `:`) preserves the literal type of `response_format` so
  // `.parse()` can infer `message.parsed` as the real schema type instead of
  // falling back to an untyped overload.
  const request = {
    model: JUDGE_MODEL,
    messages: [
      { role: 'system', content: JUDGE_PROMPT },
      { role: 'user', content: `TICKET:\n${ticketBody}` },
    ],
    response_format: zodResponseFormat(judgeOutputSchema, 'escalation_judgement'),
  } satisfies ChatCompletionCreateParamsNonStreaming;

  const startedAt = Date.now();

  try {
    const completion = await openai.chat.completions.parse(request);
    const latencyMs = Date.now() - startedAt;

    const message = completion.choices[0]?.message;
    const usage = completion.usage ?? null;
    const trace = {
      model: JUDGE_MODEL,
      request,
      response: completion,
      latencyMs,
      promptTokens: usage?.prompt_tokens ?? null,
      completionTokens: usage?.completion_tokens ?? null,
      totalTokens: usage?.total_tokens ?? null,
    };

    if (message?.refusal || !message?.parsed) {
      return {
        ...trace,
        status: 'failed',
        verdict: null,
        reasoning: null,
        error: message?.refusal ?? 'Judge model returned no parseable structured output',
      };
    }

    return {
      ...trace,
      status: 'succeeded',
      verdict: verdictFromNeedsReview(message.parsed.needs_human_review),
      reasoning: message.parsed.reasoning,
      error: null,
    };
  } catch (error) {
    return {
      status: 'failed',
      verdict: null,
      reasoning: null,
      error: error instanceof Error ? error.message : String(error),
      model: JUDGE_MODEL,
      request,
      response: null,
      latencyMs: Date.now() - startedAt,
      promptTokens: null,
      completionTokens: null,
      totalTokens: null,
    };
  }
}
