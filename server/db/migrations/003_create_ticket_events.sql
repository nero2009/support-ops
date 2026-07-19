CREATE TYPE ticket_event_type AS ENUM (
  'ticket_created',
  'status_changed',
  'run_completed',
  'note_added'
);

CREATE TABLE IF NOT EXISTS ticket_events (
  id          UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id   UUID              NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  event_type  ticket_event_type NOT NULL,
  payload     JSONB,
  created_at  TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);
