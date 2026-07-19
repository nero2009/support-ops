CREATE TABLE IF NOT EXISTS categories (
  name        TEXT        PRIMARY KEY,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO categories (name) VALUES
  ('withdrawal'),
  ('transfer_deposit'),
  ('account_access'),
  ('safelock'),
  ('account_settings'),
  ('unauthorized_debit'),
  ('target_savings'),
  ('app_issue'),
  ('other')
ON CONFLICT DO NOTHING;

ALTER TABLE tickets ADD COLUMN category TEXT REFERENCES categories(name);

ALTER TYPE ticket_event_type ADD VALUE IF NOT EXISTS 'category_changed';
