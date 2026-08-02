import { zodResponseFormat } from 'openai/helpers/zod';
import type { ChatCompletion, ChatCompletionCreateParamsNonStreaming } from 'openai/resources/chat/completions';
import { openai } from '../lib/openai';
import { RunOutput, runOutputSchema, VALID_AI_CATEGORIES } from '../domain/runs';
import { decideRoute, Route } from '../domain/routing';
import { NotFoundError } from '../errors';
import * as runRepository from '../repositories/runRepository';
import * as ticketRepository from '../repositories/ticketRepository';

const MODEL = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';

interface TriggerRunResult {
    id: string;
    status: 'succeeded' | 'failed';
    output: RunOutput;
    route: Route;
    model: string;
    request: ChatCompletionCreateParamsNonStreaming;
    response: ChatCompletion;
    error: string | null;
    latencyMs: number;
    promptTokens: number | null;
    completionTokens: number | null;
    totalTokens: number | null;
}

const SYSTEM_PROMPT = `You are a support triage assistant for PiggyVest, a Nigerian B2C savings and investment app. \
You will be given the text of a single customer support ticket. Classify it and return structured output only.

Guidance:
- category: pick the single best match from: ${VALID_AI_CATEGORIES.join(', ')}. Use "other" only if nothing else fits. (Independent of information sufficiency.)
- short_summary: one concise sentence describing the issue.
- sentiment: the customer's emotional tone.
- needs_human_review: true only if the issue is sensitive,acute distress / safety, involves money loss / fraud / account compromise that a human must review. (Not for mere vagueness.)
- is_information_sufficient: judged independently — true if the ticket has enough concrete detail to act on; false if it's too vague and a clarifying question is needed`;

export async function listRuns(ticketId: string) {
  const ticket = await ticketRepository.getTicketWithEvents(ticketId);
  if (!ticket) {
    throw new NotFoundError('Ticket not found');
  }

  const runs = await runRepository.listRunsByTicket(ticketId);
  return { runs };
}

export async function triggerRun(ticketId: string): Promise<TriggerRunResult> {
  const ticketResult = await ticketRepository.getTicketWithEvents(ticketId);
  if (!ticketResult) {
    throw new NotFoundError('Ticket not found');
  }

  const ticketBody: string = ticketResult.ticket.body;

  // `satisfies` (not `:`) preserves the literal type of `response_format` so
  // `.parse()` can infer `message.parsed` as the real schema type instead of
  // falling back to an untyped overload.
  const request = {
    model: MODEL,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Ticket text:\n\n${ticketBody}` },
    ],
    response_format: zodResponseFormat(runOutputSchema, 'ticket_triage'),
  } satisfies ChatCompletionCreateParamsNonStreaming;

  const startedAt = Date.now();

  try {
    const completion = await openai.chat.completions.parse(request);
    const latencyMs = Date.now() - startedAt;

    const message = completion.choices[0]?.message;
    const usage = completion.usage ?? null;

    if (message?.refusal || !message?.parsed) {
      const run = await runRepository.createRun({
        ticketId,
        status: 'failed',
        output: null,
        route: null,
        model: MODEL,
        request,
        response: completion,
        error: message?.refusal ?? 'Model returned no parseable structured output',
        latencyMs,
        promptTokens: usage?.prompt_tokens ?? null,
        completionTokens: usage?.completion_tokens ?? null,
        totalTokens: usage?.total_tokens ?? null,
      });
      return  run ;
    }

    const output = message.parsed;
    const route = decideRoute(output);

    const run = await runRepository.createRun({
      ticketId,
      status: 'succeeded',
      output,
      route,
      model: MODEL,
      request,
      response: completion,
      error: null,
      latencyMs,
      promptTokens: usage?.prompt_tokens ?? null,
      completionTokens: usage?.completion_tokens ?? null,
      totalTokens: usage?.total_tokens ?? null,
    });
    return run;
  } catch (error) {
    const latencyMs = Date.now() - startedAt;

    const run = await runRepository.createRun({
      ticketId,
      status: 'failed',
      output: null,
      route: null,
      model: MODEL,
      request,
      response: null,
      error: error instanceof Error ? error.message : String(error),
      latencyMs,
      promptTokens: null,
      completionTokens: null,
      totalTokens: null,
    });
    return run;
  }
}
