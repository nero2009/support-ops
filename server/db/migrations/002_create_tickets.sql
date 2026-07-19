CREATE TYPE ticket_status AS ENUM (
  'open',
  'in_progress',
  'waiting_on_customer',
  'escalated',
  'resolved',
  'closed'
);

CREATE TABLE IF NOT EXISTS tickets (
  id           UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id  UUID          NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  body         TEXT          NOT NULL,
  source       TEXT          NOT NULL DEFAULT 'twitter',
  status       ticket_status NOT NULL DEFAULT 'open',
  tweeted_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
