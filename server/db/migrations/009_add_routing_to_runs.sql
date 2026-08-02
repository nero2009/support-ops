CREATE TYPE run_route AS ENUM (
  'escalate_human',
  'policy_answer',
  'clarify',
  'auto_resolve'
);

ALTER TABLE runs ADD COLUMN is_information_sufficient BOOLEAN;
ALTER TABLE runs ADD COLUMN route run_route;
