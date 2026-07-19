WITH ranked_seed_tickets AS (
  SELECT
    t.id,
    ROW_NUMBER() OVER (
      PARTITION BY t.customer_id, t.source, t.tweeted_at, t.body
      ORDER BY COUNT(e.id) DESC, t.updated_at DESC, t.created_at ASC, t.id ASC
    ) AS duplicate_rank
  FROM tickets t
  LEFT JOIN ticket_events e ON e.ticket_id = t.id
  WHERE t.source = 'twitter'
    AND t.tweeted_at IS NOT NULL
  GROUP BY t.id
)
DELETE FROM tickets
WHERE id IN (
  SELECT id
  FROM ranked_seed_tickets
  WHERE duplicate_rank > 1
);

CREATE UNIQUE INDEX IF NOT EXISTS tickets_unique_twitter_identity_idx
ON tickets (customer_id, source, tweeted_at, body)
WHERE source = 'twitter'
  AND tweeted_at IS NOT NULL;
