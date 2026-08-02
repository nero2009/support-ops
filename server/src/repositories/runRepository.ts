import pool from '../db';
import { Route } from '../domain/routing';
import { RunOutput, RunStatus } from '../domain/runs';

export type CreateRunInput = {
  ticketId: string;
  status: RunStatus;
  output: RunOutput | null;
  route: Route | null;
  model: string;
  request: unknown;
  response: unknown;
  error: string | null;
  latencyMs: number;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
};

export async function createRun(input: CreateRunInput) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO runs (
         ticket_id, status,
         category, priority, sentiment, short_summary, needs_human_review,
         is_information_sufficient, route,
         model, request, response, error, latency_ms,
         prompt_tokens, completion_tokens, total_tokens
       )
       VALUES (
         $1, $2,
         $3, $4::ticket_priority, $5, $6, $7,
         $8, $9::run_route,
         $10, $11, $12, $13, $14,
         $15, $16, $17
       )
       RETURNING *`,
      [
        input.ticketId,
        input.status,
        input.output?.category ?? null,
        input.output?.priority ?? null,
        input.output?.sentiment ?? null,
        input.output?.short_summary ?? null,
        input.output?.needs_human_review ?? null,
        input.output?.is_information_sufficient ?? null,
        input.route,
        input.model,
        JSON.stringify(input.request),
        input.response === undefined ? null : JSON.stringify(input.response),
        input.error,
        input.latencyMs,
        input.promptTokens,
        input.completionTokens,
        input.totalTokens,
      ]
    );

    const run = rows[0];

    // A successful Run is recorded on the Ticket's activity feed. Store-only:
    // we record that triage ran, but do not mutate the Ticket's own columns.
    if (input.status === 'succeeded') {
      await client.query(
        `INSERT INTO ticket_events (ticket_id, event_type, payload)
         VALUES ($1, 'run_completed', $2)`,
        [
          input.ticketId,
          JSON.stringify({
            run_id: run.id,
            category: input.output?.category ?? null,
            priority: input.output?.priority ?? null,
            sentiment: input.output?.sentiment ?? null,
            short_summary: input.output?.short_summary ?? null,
            needs_human_review: input.output?.needs_human_review ?? null,
            is_information_sufficient: input.output?.is_information_sufficient ?? null,
            route: input.route,
          }),
        ]
      );
    }

    await client.query('COMMIT');
    return run;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// Each run carries its (optional) human annotation inline as a nested object,
// plus its most recent Judge Result (a run may have many; we only need the
// latest for display — full judge history is available via a dedicated query).
const RUN_WITH_ANNOTATION = `
  SELECT r.*, row_to_json(a.*) AS annotation, row_to_json(jr.*) AS "latestJudgeResult"
  FROM runs r
  LEFT JOIN run_annotations a ON a.run_id = r.id
  LEFT JOIN LATERAL (
    SELECT * FROM judge_results WHERE run_id = r.id ORDER BY created_at DESC LIMIT 1
  ) jr ON true
`;

export async function getRunById(runId: string) {
  const { rows } = await pool.query(`${RUN_WITH_ANNOTATION} WHERE r.id = $1`, [runId]);
  return rows[0] ?? null;
}

export async function listRunsByTicket(ticketId: string) {
  const { rows } = await pool.query(
    `${RUN_WITH_ANNOTATION} WHERE r.ticket_id = $1 ORDER BY r.created_at DESC`,
    [ticketId]
  );
  return rows;
}

export async function getLatestRun(ticketId: string) {
  const { rows } = await pool.query(
    `${RUN_WITH_ANNOTATION} WHERE r.ticket_id = $1 ORDER BY r.created_at DESC LIMIT 1`,
    [ticketId]
  );
  return rows[0] ?? null;
}
