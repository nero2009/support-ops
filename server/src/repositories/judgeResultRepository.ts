import pool from '../db';
import { JudgeEscalationResult } from '../evals/judgeEscalation';

export async function createJudgeResult(runId: string, result: JudgeEscalationResult) {
  const { rows } = await pool.query(
    `INSERT INTO judge_results (
       run_id, status, verdict, reasoning,
       model, request, response, error, latency_ms,
       prompt_tokens, completion_tokens, total_tokens
     )
     VALUES ($1, $2, $3::judge_verdict, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING *`,
    [
      runId,
      result.status,
      result.verdict,
      result.reasoning,
      result.model,
      JSON.stringify(result.request),
      result.response === undefined || result.response === null ? null : JSON.stringify(result.response),
      result.error,
      result.latencyMs,
      result.promptTokens,
      result.completionTokens,
      result.totalTokens,
    ]
  );
  return rows[0];
}

export async function listJudgeResultsByRun(runId: string) {
  const { rows } = await pool.query(
    `SELECT * FROM judge_results WHERE run_id = $1 ORDER BY created_at DESC`,
    [runId]
  );
  return rows;
}
