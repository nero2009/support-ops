CREATE TYPE annotation_verdict AS ENUM ('agree', 'disagree');

CREATE TABLE IF NOT EXISTS run_annotations (
  id                          UUID               PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id                      UUID               NOT NULL UNIQUE REFERENCES runs(id) ON DELETE CASCADE,
  verdict                     annotation_verdict NOT NULL,

  -- human-corrected ground-truth (NULL = no correction / agreed on this field)
  expected_category           TEXT               REFERENCES categories(name),
  expected_priority           ticket_priority,
  expected_sentiment          TEXT,
  expected_needs_human_review BOOLEAN,

  comment                     TEXT,

  created_at                  TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  updated_at                  TIMESTAMPTZ        NOT NULL DEFAULT NOW()
);
