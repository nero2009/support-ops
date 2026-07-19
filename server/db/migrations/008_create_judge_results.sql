CREATE TYPE judge_status AS ENUM ('succeeded', 'failed');
CREATE TYPE judge_verdict AS ENUM ('pass', 'fail');

CREATE TABLE IF NOT EXISTS judge_results (
  id                 UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id             UUID          NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  status             judge_status  NOT NULL,

  -- judge output (nullable; populated only on a successful judge call)
  verdict            judge_verdict,
  reasoning          TEXT,

  -- observability (same shape as `runs` — a judge call is a Trace too)
  model              TEXT          NOT NULL,
  request            JSONB         NOT NULL,
  response           JSONB,
  error              TEXT,
  latency_ms         INTEGER       NOT NULL,
  prompt_tokens      INTEGER,
  completion_tokens  INTEGER,
  total_tokens       INTEGER,

  created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_judge_results_run_id ON judge_results (run_id);
