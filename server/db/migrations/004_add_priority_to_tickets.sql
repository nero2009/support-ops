CREATE TYPE ticket_priority AS ENUM ('low', 'medium', 'high', 'urgent');

ALTER TABLE tickets ADD COLUMN priority ticket_priority;

ALTER TYPE ticket_event_type ADD VALUE IF NOT EXISTS 'priority_changed';
