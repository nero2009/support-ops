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

export const VALID_TICKET_EVENT_TYPES = [
  'ticket_created',
  'status_changed',
  'run_completed',
  'note_added',
  'priority_changed',
  'category_changed',
] as const;

export type TicketEventType = (typeof VALID_TICKET_EVENT_TYPES)[number];

export type Customer = {
  id: string;
  name: string;
  twitter_handle: string;
  created_at: Date;
};

export type Ticket = {
  id: string;
  customer_id: string;
  body: string;
  source: string;
  status: TicketStatus;
  tweeted_at: Date | null;
  created_at: Date;
  updated_at: Date;
  priority: TicketPriority | null;
  category: string | null;
};

export type TicketWithCustomer = Ticket & {
  customer: Customer;
};

export type TicketEvent = {
  id: string;
  ticket_id: string;
  event_type: TicketEventType;
  payload: Record<string, unknown> | null;
  created_at: Date;
};
