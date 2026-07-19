CREATE TYPE run_status AS ENUM ('succeeded', 'failed');

CREATE TABLE IF NOT EXISTS runs (
  id                 UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id          UUID        NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  status             run_status  NOT NULL,

  -- structured output (nullable; populated only on a successful run)
  category           TEXT        REFERENCES categories(name),
  priority           ticket_priority,
  sentiment          TEXT,
  short_summary      TEXT,
  needs_human_review BOOLEAN,

  -- observability
  model              TEXT        NOT NULL,
  request            JSONB       NOT NULL,
  response           JSONB,
  error              TEXT,
  latency_ms         INTEGER     NOT NULL,
  prompt_tokens      INTEGER,
  completion_tokens  INTEGER,
  total_tokens       INTEGER,

  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_runs_ticket_id ON runs (ticket_id);
