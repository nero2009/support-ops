import pool from '../db';
import { ConflictError } from '../errors';
import {
  Customer,
  Ticket,
  TicketEvent,
  TicketPriority,
  TicketStatus,
  TicketWithCustomer,
} from '../domain/tickets';

export type ListTicketsOptions = {
  status: TicketStatus | null;
  page: number;
  limit: number;
};

export async function listTickets({ status, page, limit }: ListTicketsOptions) {
  const offset = (page - 1) * limit;

  const whereClause = status ? 'WHERE t.status = $1::ticket_status' : '';
  const dataParams = status ? [status, limit, offset] : [limit, offset];
  const limitParam = status ? 2 : 1;
  const offsetParam = status ? 3 : 2;

  const [dataResult, countResult] = await Promise.all([
    pool.query<TicketWithCustomer>(
      `SELECT t.*, row_to_json(c.*) AS customer
       FROM tickets t
       JOIN customers c ON c.id = t.customer_id
       ${whereClause}
       ORDER BY
         CASE t.priority
           WHEN 'urgent' THEN 1
           WHEN 'high'   THEN 2
           WHEN 'medium' THEN 3
           WHEN 'low'    THEN 4
           ELSE 5
         END,
         t.tweeted_at DESC NULLS LAST, t.created_at DESC
       LIMIT $${limitParam} OFFSET $${offsetParam}`,
      dataParams
    ),
    pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM tickets t ${whereClause}`,
      status ? [status] : []
    ),
  ]);

  return {
    data: dataResult.rows,
    total: countResult.rows[0].total,
    page,
    limit,
  };
}

export async function getTicketBody(id: string): Promise<string | null> {
  const { rows } = await pool.query<{ body: string }>('SELECT body FROM tickets WHERE id = $1', [id]);
  return rows[0]?.body ?? null;
}

export async function getTicketWithEvents(
  id: string
): Promise<{ ticket: TicketWithCustomer; events: TicketEvent[] } | null> {
  const [ticketResult, eventsResult] = await Promise.all([
    pool.query<TicketWithCustomer>(
      `SELECT t.*, row_to_json(c.*) AS customer
       FROM tickets t
       JOIN customers c ON c.id = t.customer_id
       WHERE t.id = $1`,
      [id]
    ),
    pool.query<TicketEvent>(
      `SELECT * FROM ticket_events WHERE ticket_id = $1 ORDER BY created_at ASC`,
      [id]
    ),
  ]);

  if (ticketResult.rows.length === 0) {
    return null;
  }

  return { ticket: ticketResult.rows[0], events: eventsResult.rows };
}

export async function updateTicketStatus(id: string, status: TicketStatus): Promise<Ticket | null> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const currentResult = await client.query<{ status: TicketStatus }>(
      'SELECT status FROM tickets WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (currentResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    const previousStatus = currentResult.rows[0].status;
    const { rows } = await client.query<Ticket>(
      `UPDATE tickets SET status = $1::ticket_status, updated_at = NOW()
       WHERE id = $2 RETURNING *`,
      [status, id]
    );

    await client.query(
      `INSERT INTO ticket_events (ticket_id, event_type, payload)
       VALUES ($1, 'status_changed', $2)`,
      [id, JSON.stringify({ from: previousStatus, to: status })]
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function addTicketNote(id: string, note: string): Promise<TicketEvent | null> {
  const { rows } = await pool.query<TicketEvent>(
    `INSERT INTO ticket_events (ticket_id, event_type, payload)
     SELECT id, 'note_added', $2
     FROM tickets
     WHERE id = $1
     RETURNING *`,
    [id, JSON.stringify({ note })]
  );

  return rows[0] ?? null;
}

export async function updateTicketCategory(id: string, category: string): Promise<Ticket | null> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const currentResult = await client.query<{ category: string | null }>(
      'SELECT category FROM tickets WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (currentResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    const previousCategory = currentResult.rows[0].category;

    const { rows } = await client.query<Ticket>(
      `UPDATE tickets SET category = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [category, id]
    );

    await client.query(
      `INSERT INTO ticket_events (ticket_id, event_type, payload)
       VALUES ($1, 'category_changed', $2)`,
      [id, JSON.stringify({ from: previousCategory, to: category })]
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function updateTicketPriority(id: string, priority: TicketPriority): Promise<Ticket | null> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const currentResult = await client.query<{ priority: TicketPriority | null }>(
      'SELECT priority FROM tickets WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (currentResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    const previousPriority = currentResult.rows[0].priority;

    const { rows } = await client.query<Ticket>(
      `UPDATE tickets SET priority = $1::ticket_priority, updated_at = NOW()
       WHERE id = $2 RETURNING *`,
      [priority, id]
    );

    await client.query(
      `INSERT INTO ticket_events (ticket_id, event_type, payload)
       VALUES ($1, 'priority_changed', $2)`,
      [id, JSON.stringify({ from: previousPriority, to: priority })]
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export type CreateTicketInput = {
  name: string;
  twitter_handle: string;
  body: string;
  tweeted_at: string | null;
  source: string;
};

export async function createTicket(input: CreateTicketInput): Promise<TicketWithCustomer> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows: customerRows } = await client.query<Customer>(
      `INSERT INTO customers (name, twitter_handle)
       VALUES ($1, $2)
       ON CONFLICT (twitter_handle) DO UPDATE SET name = EXCLUDED.name
       RETURNING *`,
      [input.name, input.twitter_handle]
    );
    const customer = customerRows[0];

    const { rows: ticketRows } = await client.query<Ticket>(
      `INSERT INTO tickets (customer_id, body, source, tweeted_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [customer.id, input.body, input.source, input.tweeted_at]
    );
    const ticket = ticketRows[0];

    await client.query(
      `INSERT INTO ticket_events (ticket_id, event_type, payload)
       VALUES ($1, 'ticket_created', $2)`,
      [ticket.id, JSON.stringify({ source: input.source, twitter_handle: input.twitter_handle })]
    );

    await client.query('COMMIT');
    return { ...ticket, customer };
  } catch (error) {
    await client.query('ROLLBACK');
    if ((error as { code?: string }).code === '23505') {
      throw new ConflictError('A ticket with this exact content and timestamp already exists for this customer.');
    }
    throw error;
  } finally {
    client.release();
  }
}
