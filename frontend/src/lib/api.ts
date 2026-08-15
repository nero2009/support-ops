export type TicketStatus =
  | 'open'
  | 'in_progress'
  | 'waiting_on_customer'
  | 'escalated'
  | 'resolved'
  | 'closed';

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

export type TicketEventType =
  | 'ticket_created'
  | 'status_changed'
  | 'priority_changed'
  | 'category_changed'
  | 'run_completed'
  | 'note_added';

export type RunStatus = 'succeeded' | 'failed';

export type Sentiment = 'positive' | 'negative' | 'neutral';

export type RunRoute = 'escalate_human' | 'policy_answer' | 'clarify' | 'auto_resolve';

export interface AutoResolveResult {
  reply: string;
  toolRounds: number;
}

export type AnnotationVerdict = 'agree' | 'disagree';

export interface RunAnnotation {
  id: string;
  run_id: string;
  verdict: AnnotationVerdict;
  expected_category: string | null;
  expected_priority: TicketPriority | null;
  expected_sentiment: Sentiment | null;
  expected_needs_human_review: boolean | null;
  comment: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnnotationInput {
  verdict: AnnotationVerdict;
  expected_category?: string | null;
  expected_priority?: TicketPriority | null;
  expected_sentiment?: Sentiment | null;
  expected_needs_human_review?: boolean | null;
  comment?: string | null;
}

export type JudgeResultStatus = 'succeeded' | 'failed';

export type JudgeVerdict = 'pass' | 'fail';

export interface JudgeResult {
  id: string;
  run_id: string;
  status: JudgeResultStatus;
  verdict: JudgeVerdict | null;
  reasoning: string | null;
  model: string;
  error: string | null;
  latency_ms: number;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  total_tokens: number | null;
  created_at: string;
}

export interface Run {
  id: string;
  ticket_id: string;
  status: RunStatus;
  category: string | null;
  priority: TicketPriority | null;
  sentiment: Sentiment | null;
  short_summary: string | null;
  needs_human_review: boolean | null;
  is_information_sufficient: boolean | null;
  route: RunRoute | null;
  model: string;
  request: unknown;
  response: unknown;
  error: string | null;
  latency_ms: number;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  total_tokens: number | null;
  created_at: string;
  annotation: RunAnnotation | null;
  latestJudgeResult: JudgeResult | null;
}

export interface Customer {
  id: string;
  name: string;
  twitter_handle: string;
  created_at: string;
}

export interface Category {
  name: string;
  created_at: string;
}

export interface Ticket {
  id: string;
  customer_id: string;
  body: string;
  source: string;
  status: TicketStatus;
  priority: TicketPriority | null;
  category: string | null;
  tweeted_at: string | null;
  created_at: string;
  updated_at: string;
  customer: Customer;
}

export interface TicketEvent {
  id: string;
  ticket_id: string;
  event_type: TicketEventType;
  payload: Record<string, unknown> | null;
  created_at: string;
}

export interface TicketsResponse {
  data: Ticket[];
  total: number;
  page: number;
  limit: number;
}

export interface TicketDetailResponse {
  ticket: Ticket;
  events: TicketEvent[];
  latestRun: Run | null;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  categories: {
    list: () => apiFetch<Category[]>('/api/categories'),
    create: (name: string) =>
      apiFetch<Category>('/api/categories', {
        method: 'POST',
        body: JSON.stringify({ name }),
      }),
  },
  tickets: {
    create: (input: { name: string; twitter_handle: string; body: string; tweeted_at: string | null }) =>
      apiFetch<{ ticket: Ticket }>('/api/tickets', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    list: (params: { status?: TicketStatus; page?: number; limit?: number } = {}) => {
      const qs = new URLSearchParams();
      if (params.status) qs.set('status', params.status);
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));
      return apiFetch<TicketsResponse>(`/api/tickets?${qs}`);
    },
    get: (id: string) => apiFetch<TicketDetailResponse>(`/api/tickets/${id}`),
    updateStatus: (id: string, status: TicketStatus) =>
      apiFetch<{ ticket: Ticket }>(`/api/tickets/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    updateCategory: (id: string, category: string) =>
      apiFetch<{ ticket: Ticket }>(`/api/tickets/${id}/category`, {
        method: 'PATCH',
        body: JSON.stringify({ category }),
      }),
    updatePriority: (id: string, priority: TicketPriority) =>
      apiFetch<{ ticket: Ticket }>(`/api/tickets/${id}/priority`, {
        method: 'PATCH',
        body: JSON.stringify({ priority }),
      }),
    addNote: (id: string, note: string) =>
      apiFetch<{ event: TicketEvent }>(`/api/tickets/${id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ note }),
      }),
    triggerRun: (id: string) =>
      apiFetch<{ run: Run; actionResult: AutoResolveResult | null }>(
        `/api/tickets/${id}/runs`,
        { method: 'POST' },
      ),
    listRuns: (id: string) =>
      apiFetch<{ runs: Run[] }>(`/api/tickets/${id}/runs`),
  },
  runs: {
    getAnnotation: (runId: string) =>
      apiFetch<{ annotation: RunAnnotation | null }>(`/api/runs/${runId}/annotation`),
    saveAnnotation: (runId: string, input: AnnotationInput) =>
      apiFetch<{ annotation: RunAnnotation }>(`/api/runs/${runId}/annotation`, {
        method: 'PUT',
        body: JSON.stringify(input),
      }),
    triggerJudge: (runId: string) =>
      apiFetch<{ judgeResult: JudgeResult }>(`/api/runs/${runId}/judge`, {
        method: 'POST',
      }),
  },
};
