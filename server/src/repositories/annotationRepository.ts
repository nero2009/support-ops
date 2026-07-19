import pool from '../db';
import { AnnotationInput } from '../domain/annotations';

export async function getAnnotation(runId: string) {
  const { rows } = await pool.query(
    `SELECT * FROM run_annotations WHERE run_id = $1`,
    [runId]
  );
  return rows[0] ?? null;
}

// One annotation per run: insert, or update the existing one in place.
export async function upsertAnnotation(runId: string, input: AnnotationInput) {
  const { rows } = await pool.query(
    `INSERT INTO run_annotations (
       run_id, verdict,
       expected_category, expected_priority, expected_sentiment, expected_needs_human_review,
       comment
     )
     VALUES ($1, $2, $3, $4::ticket_priority, $5, $6, $7)
     ON CONFLICT (run_id) DO UPDATE SET
       verdict                     = EXCLUDED.verdict,
       expected_category           = EXCLUDED.expected_category,
       expected_priority           = EXCLUDED.expected_priority,
       expected_sentiment          = EXCLUDED.expected_sentiment,
       expected_needs_human_review = EXCLUDED.expected_needs_human_review,
       comment                     = EXCLUDED.comment,
       updated_at                  = NOW()
     RETURNING *`,
    [
      runId,
      input.verdict,
      input.expected_category ?? null,
      input.expected_priority ?? null,
      input.expected_sentiment ?? null,
      input.expected_needs_human_review ?? null,
      input.comment ?? null,
    ]
  );
  return rows[0];
}
