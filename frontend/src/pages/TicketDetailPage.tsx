import { useState, type ReactNode } from 'react'
import { useParams, useNavigate } from 'react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type JudgeResult, type Run, type Sentiment, type TicketEvent, type TicketPriority, type TicketStatus } from '@/src/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

const STATUSES: TicketStatus[] = [
  'open',
  'in_progress',
  'waiting_on_customer',
  'escalated',
  'resolved',
  'closed',
]

const STATUS_COLORS: Record<TicketStatus, string> = {
  open:                 'bg-blue-100 text-blue-800',
  in_progress:          'bg-yellow-100 text-yellow-800',
  waiting_on_customer:  'bg-purple-100 text-purple-800',
  escalated:            'bg-red-100 text-red-800',
  resolved:             'bg-green-100 text-green-800',
  closed:               'bg-gray-100 text-gray-600',
}

const PRIORITIES: TicketPriority[] = ['low', 'medium', 'high', 'urgent']

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  urgent: 'bg-red-100 text-red-700',
  high:   'bg-orange-100 text-orange-700',
  medium: 'bg-blue-100 text-blue-700',
  low:    'bg-slate-100 text-slate-600',
}

function formatDateTime(dateStr: string) {
  return new Date(dateStr).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function EventItem({ event }: { event: TicketEvent }) {
  const time = formatDateTime(event.created_at)

  if (event.event_type === 'ticket_created') {
    return (
      <div className="flex gap-3 text-sm">
        <span className="text-muted-foreground shrink-0 w-36">{time}</span>
        <span className="text-muted-foreground">Ticket created</span>
      </div>
    )
  }

  if (event.event_type === 'status_changed') {
    const { from, to } = (event.payload ?? {}) as { from?: string; to?: string }
    return (
      <div className="flex gap-3 text-sm">
        <span className="text-muted-foreground shrink-0 w-36">{time}</span>
        <span>
          Status changed{' '}
          <span className="font-medium">{from?.replace(/_/g, ' ')}</span>
          {' → '}
          <span className="font-medium">{to?.replace(/_/g, ' ')}</span>
        </span>
      </div>
    )
  }

  if (event.event_type === 'note_added') {
    const { note } = (event.payload ?? {}) as { note?: string }
    return (
      <div className="flex gap-3 text-sm">
        <span className="text-muted-foreground shrink-0 w-36">{time}</span>
        <div>
          <span className="text-muted-foreground text-xs uppercase tracking-wide">Note</span>
          <p className="mt-0.5">{note}</p>
        </div>
      </div>
    )
  }

  if (event.event_type === 'category_changed') {
    const { from, to } = (event.payload ?? {}) as { from?: string | null; to?: string }
    return (
      <div className="flex gap-3 text-sm">
        <span className="text-muted-foreground shrink-0 w-36">{time}</span>
        <span>
          Category set to <span className="font-medium">{to?.replace(/_/g, ' ')}</span>
          {from ? <> (was <span className="font-medium">{from.replace(/_/g, ' ')}</span>)</> : ''}
        </span>
      </div>
    )
  }

  if (event.event_type === 'priority_changed') {
    const { from, to } = (event.payload ?? {}) as { from?: string | null; to?: string }
    return (
      <div className="flex gap-3 text-sm">
        <span className="text-muted-foreground shrink-0 w-36">{time}</span>
        <span>
          Priority set to <span className="font-medium">{to}</span>
          {from ? <> (was <span className="font-medium">{from}</span>)</> : ''}
        </span>
      </div>
    )
  }

  if (event.event_type === 'run_completed') {
    const { short_summary } = (event.payload ?? {}) as { short_summary?: string }
    return (
      <div className="flex gap-3 text-sm">
        <span className="text-muted-foreground shrink-0 w-36">{time}</span>
        <div>
          <span className="text-muted-foreground text-xs uppercase tracking-wide">AI triage run</span>
          {short_summary && <p className="mt-0.5">{short_summary}</p>}
        </div>
      </div>
    )
  }

  return null
}

const SENTIMENT_COLORS: Record<string, string> = {
  positive: 'bg-green-100 text-green-700',
  neutral:  'bg-slate-100 text-slate-600',
  negative: 'bg-red-100 text-red-700',
}

const ROUTE_COLORS: Record<string, string> = {
  escalate_human: 'bg-red-100 text-red-800',
  policy_answer:  'bg-purple-100 text-purple-800',
  clarify:        'bg-blue-100 text-blue-800',
  auto_resolve:   'bg-green-100 text-green-700',
}

const SENTIMENTS: Sentiment[] = ['positive', 'neutral', 'negative']

const NONE = '__none__'

function RunAnnotationEditor({
  run,
  ticketId,
  categories,
}: {
  run: Run
  ticketId: string
  categories: string[]
}) {
  const queryClient = useQueryClient()
  const existing = run.annotation
  const [editing, setEditing] = useState(false)

  const [verdict, setVerdict] = useState<'agree' | 'disagree'>(existing?.verdict ?? 'disagree')
  const [expCategory, setExpCategory] = useState(existing?.expected_category ?? NONE)
  const [expPriority, setExpPriority] = useState(existing?.expected_priority ?? NONE)
  const [expSentiment, setExpSentiment] = useState<string>(existing?.expected_sentiment ?? NONE)
  const [expReview, setExpReview] = useState(
    existing?.expected_needs_human_review == null ? NONE : String(existing.expected_needs_human_review)
  )
  const [comment, setComment] = useState(existing?.comment ?? '')

  const mutation = useMutation({
    mutationFn: () =>
      api.runs.saveAnnotation(run.id, {
        verdict,
        expected_category: expCategory === NONE ? null : expCategory,
        expected_priority: expPriority === NONE ? null : (expPriority as TicketPriority),
        expected_sentiment: expSentiment === NONE ? null : (expSentiment as Sentiment),
        expected_needs_human_review: expReview === NONE ? null : expReview === 'true',
        comment: comment.trim() ? comment.trim() : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] })
      setEditing(false)
    },
  })

  if (!editing) {
    if (!existing) {
      return (
        <button
          type="button"
          className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
          onClick={() => setEditing(true)}
        >
          + Annotate this run
        </button>
      )
    }

    const corrections: string[] = []
    if (existing.expected_category && existing.expected_category !== run.category)
      corrections.push(`category → ${existing.expected_category.replace(/_/g, ' ')}`)
    if (existing.expected_priority && existing.expected_priority !== run.priority)
      corrections.push(`priority → ${existing.expected_priority}`)
    if (existing.expected_sentiment && existing.expected_sentiment !== run.sentiment)
      corrections.push(`sentiment → ${existing.expected_sentiment}`)
    if (
      existing.expected_needs_human_review != null &&
      existing.expected_needs_human_review !== run.needs_human_review
    )
      corrections.push(`needs review → ${existing.expected_needs_human_review ? 'yes' : 'no'}`)

    return (
      <div className="rounded-md border bg-muted/30 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wide text-muted-foreground">Annotation</span>
            <Badge
              variant="outline"
              className={existing.verdict === 'agree' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-800'}
            >
              {existing.verdict}
            </Badge>
          </div>
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
            onClick={() => setEditing(true)}
          >
            Edit
          </button>
        </div>
        {corrections.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {corrections.map((c) => (
              <Badge key={c} variant="outline" className="bg-red-50 text-red-700 border-red-200">
                {c}
              </Badge>
            ))}
          </div>
        )}
        {existing.comment && <p className="text-sm whitespace-pre-wrap">{existing.comment}</p>}
      </div>
    )
  }

  return (
    <div className="rounded-md border p-3 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Verdict">
          <Select value={verdict} onValueChange={(v) => setVerdict(v as 'agree' | 'disagree')}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="agree">agree</SelectItem>
              <SelectItem value="disagree">disagree</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Expected category">
          <Select value={expCategory} onValueChange={setExpCategory}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>— no correction —</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c} value={c}>{c.replace(/_/g, ' ')}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Expected priority">
          <Select value={expPriority} onValueChange={setExpPriority}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>— no correction —</SelectItem>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Expected sentiment">
          <Select value={expSentiment} onValueChange={setExpSentiment}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>— no correction —</SelectItem>
              {SENTIMENTS.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Expected needs review">
          <Select value={expReview} onValueChange={setExpReview}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>— no correction —</SelectItem>
              <SelectItem value="true">yes</SelectItem>
              <SelectItem value="false">no</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Comment">
        <Textarea
          placeholder="What's wrong with this AI response?"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
        />
      </Field>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving…' : 'Save annotation'}
        </Button>
        <button
          type="button"
          className="text-xs text-muted-foreground hover:text-foreground"
          onClick={() => setEditing(false)}
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

function JudgeResultPanel({ run, ticketId }: { run: Run; ticketId: string }) {
  const queryClient = useQueryClient()
  const latest = run.latestJudgeResult

  const mutation = useMutation({
    mutationFn: () => api.runs.triggerJudge(run.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] })
    },
  })

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs uppercase tracking-wide text-muted-foreground">
          LLM-as-judge · escalation decision
        </span>
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
        >
          {mutation.isPending ? 'Judging…' : latest ? 'Re-judge' : 'Judge escalation'}
        </Button>
      </div>

      {!latest ? (
        <p className="text-xs text-muted-foreground">
          Not judged yet. This scores only the needs_human_review decision, independently of any human annotation.
        </p>
      ) : (
        <JudgeResultSummary result={latest} />
      )}
    </div>
  )
}

function JudgeResultSummary({ result }: { result: JudgeResult }) {
  if (result.status === 'failed') {
    return (
      <div className="rounded-md border bg-muted/30 p-3 space-y-1">
        <Badge className="bg-red-100 text-red-700" variant="outline">judge error</Badge>
        <p className="text-sm text-destructive whitespace-pre-wrap">{result.error}</p>
      </div>
    )
  }

  return (
    <div className="rounded-md border bg-muted/30 p-3 space-y-2">
      <Badge
        variant="outline"
        className={result.verdict === 'pass' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}
      >
        {result.verdict}
      </Badge>
      {result.reasoning && <p className="text-sm whitespace-pre-wrap">{result.reasoning}</p>}
      <p className="text-xs text-muted-foreground">
        {result.model} · {result.latency_ms} ms
        {result.total_tokens != null ? ` · ${result.total_tokens} tokens` : ''} · {formatDateTime(result.created_at)}
      </p>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-muted-foreground">{label}</label>
      {children}
    </div>
  )
}

function AiResultCard({
  run,
  ticketId,
  categories,
  onRun,
  isRunning,
}: {
  run: Run | null
  ticketId: string
  categories: string[]
  onRun: () => void
  isRunning: boolean
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-4">
          <CardTitle className="text-sm">AI Triage</CardTitle>
          <Button size="sm" onClick={onRun} disabled={isRunning}>
            {isRunning ? 'Running…' : run ? 'Re-run AI' : 'Run AI'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {!run ? (
          <p className="text-sm text-muted-foreground">
            No AI run yet. Click “Run AI” to triage this ticket. Results are suggestions only and do not change the ticket.
          </p>
        ) : run.status === 'failed' ? (
          <div className="space-y-2">
            <Badge className="bg-red-100 text-red-700" variant="outline">failed</Badge>
            <p className="text-sm text-destructive whitespace-pre-wrap">{run.error}</p>
            <p className="text-xs text-muted-foreground">
              {run.model} · {run.latency_ms} ms · {formatDateTime(run.created_at)}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm">{run.short_summary}</p>
            <div className="flex flex-wrap items-center gap-2">
              {run.category && (
                <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                  {run.category.replace(/_/g, ' ')}
                </Badge>
              )}
              {run.priority && (
                <Badge className={PRIORITY_COLORS[run.priority]} variant="outline">
                  {run.priority}
                </Badge>
              )}
              {run.sentiment && (
                <Badge className={SENTIMENT_COLORS[run.sentiment]} variant="outline">
                  {run.sentiment}
                </Badge>
              )}
              {run.needs_human_review && (
                <Badge className="bg-amber-100 text-amber-800" variant="outline">
                  needs human review
                </Badge>
              )}
              {run.is_information_sufficient === false && (
                <Badge className="bg-blue-50 text-blue-700 border-blue-200" variant="outline">
                  insufficient detail
                </Badge>
              )}
              {run.is_information_sufficient === true && (
                <Badge className="bg-slate-50 text-slate-600 border-slate-200" variant="outline">
                  sufficient detail
                </Badge>
              )}
              {run.route && (
                <Badge className={ROUTE_COLORS[run.route]} variant="outline">
                  route: {run.route.replace(/_/g, ' ')}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {run.model} · {run.latency_ms} ms
              {run.total_tokens != null ? ` · ${run.total_tokens} tokens` : ''} · {formatDateTime(run.created_at)}
            </p>
            <p className="text-xs text-muted-foreground">
              Suggestions only — your status, priority and category are unchanged.
            </p>
            <div className="pt-2 border-t">
              <RunAnnotationEditor run={run} ticketId={ticketId} categories={categories} />
            </div>
            <div className="pt-2 border-t">
              <JudgeResultPanel run={run} ticketId={ticketId} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function TicketDetailPage() {
  const { ticketId } = useParams<{ ticketId: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [showNewCategory, setShowNewCategory] = useState(false)

  const { data, isLoading, isError } = useQuery({
    queryKey: ['ticket', ticketId],
    queryFn: () => api.tickets.get(ticketId!),
    enabled: !!ticketId,
  })

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.categories.list(),
  })

  const statusMutation = useMutation({
    mutationFn: (status: TicketStatus) => api.tickets.updateStatus(ticketId!, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] })
      queryClient.invalidateQueries({ queryKey: ['tickets'] })
    },
  })

  const categoryMutation = useMutation({
    mutationFn: (category: string) => api.tickets.updateCategory(ticketId!, category),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] })
      queryClient.invalidateQueries({ queryKey: ['tickets'] })
    },
  })

  const createCategoryMutation = useMutation({
    mutationFn: (name: string) => api.categories.create(name),
    onSuccess: (newCategory) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      categoryMutation.mutate(newCategory.name)
      setNewCategory('')
      setShowNewCategory(false)
    },
  })

  const priorityMutation = useMutation({
    mutationFn: (priority: TicketPriority) => api.tickets.updatePriority(ticketId!, priority),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] })
      queryClient.invalidateQueries({ queryKey: ['tickets'] })
    },
  })

  const noteMutation = useMutation({
    mutationFn: (text: string) => api.tickets.addNote(ticketId!, text),
    onSuccess: () => {
      setNote('')
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] })
    },
  })

  const runMutation = useMutation({
    mutationFn: () => api.tickets.triggerRun(ticketId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] })
    },
  })

  if (isLoading) {
    return <div className="p-6 text-sm text-muted-foreground">Loading…</div>
  }

  if (isError || !data) {
    return <div className="p-6 text-sm text-destructive">Failed to load ticket.</div>
  }

  const { ticket, events, latestRun } = data

  return (
    <div className="p-6 max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/tickets')}>
          ← Back
        </Button>
      </div>

      {/* Customer + meta */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle className="text-base">{ticket.customer.name}</CardTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                {ticket.customer.twitter_handle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={STATUS_COLORS[ticket.status]} variant="outline">
                {ticket.status.replace(/_/g, ' ')}
              </Badge>
              {ticket.priority && (
                <Badge className={PRIORITY_COLORS[ticket.priority]} variant="outline">
                  {ticket.priority}
                </Badge>
              )}
              {ticket.category && (
                <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                  {ticket.category.replace(/_/g, ' ')}
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{ticket.body}</p>
          {ticket.tweeted_at && (
            <p className="text-xs text-muted-foreground mt-3">
              Tweeted {formatDateTime(ticket.tweeted_at)}
            </p>
          )}
        </CardContent>
      </Card>

      {/* AI triage */}
      <AiResultCard
        run={latestRun}
        ticketId={ticketId!}
        categories={(categoriesData ?? []).map((c) => c.name)}
        onRun={() => runMutation.mutate()}
        isRunning={runMutation.isPending}
      />

      {/* Status change */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Change Status</CardTitle>
        </CardHeader>
        <CardContent>
          <Select
            value={ticket.status}
            onValueChange={(v) => statusMutation.mutate(v as TicketStatus)}
            disabled={statusMutation.isPending}
          >
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Category */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Category</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select
            value={ticket.category ?? ''}
            onValueChange={(v) => categoryMutation.mutate(v)}
            disabled={categoryMutation.isPending}
          >
            <SelectTrigger className="w-56">
              <SelectValue placeholder="Set category…" />
            </SelectTrigger>
            <SelectContent>
              {(categoriesData ?? []).map((c) => (
                <SelectItem key={c.name} value={c.name}>
                  {c.name.replace(/_/g, ' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {!showNewCategory ? (
            <button
              type="button"
              className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
              onClick={() => setShowNewCategory(true)}
            >
              + Add new category
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <input
                autoFocus
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newCategory.trim()) {
                    createCategoryMutation.mutate(newCategory.trim())
                  }
                  if (e.key === 'Escape') {
                    setShowNewCategory(false)
                    setNewCategory('')
                  }
                }}
                placeholder="e.g. interest_dispute"
                className="h-8 w-48 rounded-md border border-input bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                disabled={!newCategory.trim() || createCategoryMutation.isPending}
                onClick={() => createCategoryMutation.mutate(newCategory.trim())}
              >
                {createCategoryMutation.isPending ? 'Creating…' : 'Create & set'}
              </Button>
              <button
                type="button"
                className="text-xs text-muted-foreground hover:text-foreground"
                onClick={() => { setShowNewCategory(false); setNewCategory('') }}
              >
                Cancel
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Priority change */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Change Priority</CardTitle>
        </CardHeader>
        <CardContent>
          <Select
            value={ticket.priority ?? ''}
            onValueChange={(v) => priorityMutation.mutate(v as TicketPriority)}
            disabled={priorityMutation.isPending}
          >
            <SelectTrigger className="w-56">
              <SelectValue placeholder="Set priority…" />
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Add note */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Add Note</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            placeholder="Write an internal note…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
          />
          <Button
            size="sm"
            onClick={() => noteMutation.mutate(note)}
            disabled={!note.trim() || noteMutation.isPending}
          >
            {noteMutation.isPending ? 'Saving…' : 'Add Note'}
          </Button>
        </CardContent>
      </Card>

      {/* Activity feed */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activity yet.</p>
          ) : (
            <div className="space-y-3">
              {events.map((event) => (
                <EventItem key={event.id} event={event} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
