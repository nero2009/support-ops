export const VALID_TICKET_STATUSES = [
  'open',
  'in_progress',
  'waiting_on_customer',
  'escalated',
  'resolved',
  'closed',
] as const;

export type TicketStatus = (typeof VALID_TICKET_STATUSES)[number];

export function isTicketStatus(value: unknown): value is TicketStatus {
  return typeof value === 'string' && VALID_TICKET_STATUSES.includes(value as TicketStatus);
}

export const VALID_TICKET_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

export type TicketPriority = (typeof VALID_TICKET_PRIORITIES)[number];

export function isTicketPriority(value: unknown): value is TicketPriority {
  return typeof value === 'string' && VALID_TICKET_PRIORITIES.includes(value as TicketPriority);
}

export const PRIORITY_SORT_ORDER: Record<TicketPriority, number> = {
  urgent: 1,
  high:   2,
  medium: 3,
  low:    4,
};
