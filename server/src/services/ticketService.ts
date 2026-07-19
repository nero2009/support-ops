import { isTicketPriority, isTicketStatus, VALID_TICKET_PRIORITIES, VALID_TICKET_STATUSES } from '../domain/tickets';
import { NotFoundError, ValidationError } from '../errors';
import * as ticketRepository from '../repositories/ticketRepository';
import * as runRepository from '../repositories/runRepository';

type ListTicketsInput = {
  status?: unknown;
  page?: unknown;
  limit?: unknown;
};

function parsePositiveInt(value: unknown, fallback: number) {
  const parsed = parseInt(String(value ?? fallback), 10);
  return Math.max(1, Number.isNaN(parsed) ? fallback : parsed);
}

export function listTickets(input: ListTicketsInput) {
  const page = parsePositiveInt(input.page, 1);
  const limit = Math.min(100, parsePositiveInt(input.limit, 20));
  const status = isTicketStatus(input.status) ? input.status : null;

  return ticketRepository.listTickets({ status, page, limit });
}

export async function getTicket(id: string) {
  const result = await ticketRepository.getTicketWithEvents(id);

  if (!result) {
    throw new NotFoundError('Ticket not found');
  }

  const latestRun = await runRepository.getLatestRun(id);

  return { ...result, latestRun };
}

export async function createTicket(input: unknown) {
  const body = input as Record<string, unknown>;

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const twitter_handle = typeof body.twitter_handle === 'string' ? body.twitter_handle.trim() : '';
  const complaint = typeof body.body === 'string' ? body.body.trim() : '';
  const tweeted_at = typeof body.tweeted_at === 'string' ? body.tweeted_at.trim() : null;

  if (!name) throw new ValidationError('name is required');
  if (!twitter_handle.startsWith('@')) throw new ValidationError('twitter_handle must start with @');
  if (!complaint) throw new ValidationError('body is required');

  if (tweeted_at) {
    const d = new Date(tweeted_at);
    if (isNaN(d.getTime())) throw new ValidationError('tweeted_at must be a valid ISO timestamp');
  }

  const ticket = await ticketRepository.createTicket({
    name,
    twitter_handle,
    body: complaint,
    tweeted_at,
    source: 'twitter',
  });

  return { ticket };
}

export async function updateTicketStatus(id: string, status: unknown) {
  if (!isTicketStatus(status)) {
    throw new ValidationError(`status must be one of: ${VALID_TICKET_STATUSES.join(', ')}`);
  }

  const ticket = await ticketRepository.updateTicketStatus(id, status);

  if (!ticket) {
    throw new NotFoundError('Ticket not found');
  }

  return { ticket };
}

export async function updateTicketCategory(id: string, category: unknown) {
  if (typeof category !== 'string' || category.trim().length === 0) {
    throw new ValidationError('category is required');
  }

  const ticket = await ticketRepository.updateTicketCategory(id, category.trim());

  if (!ticket) {
    throw new NotFoundError('Ticket not found');
  }

  return { ticket };
}

export async function updateTicketPriority(id: string, priority: unknown) {
  if (!isTicketPriority(priority)) {
    throw new ValidationError(`priority must be one of: ${VALID_TICKET_PRIORITIES.join(', ')}`);
  }

  const ticket = await ticketRepository.updateTicketPriority(id, priority);

  if (!ticket) {
    throw new NotFoundError('Ticket not found');
  }

  return { ticket };
}

export async function addTicketNote(id: string, note: unknown) {
  if (typeof note !== 'string' || note.trim().length === 0) {
    throw new ValidationError('note is required');
  }

  const event = await ticketRepository.addTicketNote(id, note.trim());

  if (!event) {
    throw new NotFoundError('Ticket not found');
  }

  return { event };
}