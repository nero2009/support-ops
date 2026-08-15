import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { api, type TicketPriority, type TicketStatus } from '@/src/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import NewTicketSheet from '@/src/components/NewTicketSheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type StatusFilter = 'all' | TicketStatus

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'waiting_on_customer', label: 'Waiting' },
  { value: 'escalated', label: 'Escalated' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
]

const STATUS_FILTERS = new Set<string>(STATUS_TABS.map(({ value }) => value))

function parseStatusFilter(value: string | null): StatusFilter {
  if (value && STATUS_FILTERS.has(value)) return value as StatusFilter
  return 'all'
}

function parsePage(value: string | null): number {
  const page = Number(value)
  return Number.isInteger(page) && page > 0 ? page : 1
}

const STATUS_COLORS: Record<TicketStatus, string> = {
  open: 'border-blue-200 bg-blue-50 text-blue-700',
  in_progress: 'border-amber-200 bg-amber-50 text-amber-700',
  waiting_on_customer: 'border-violet-200 bg-violet-50 text-violet-700',
  escalated: 'border-red-200 bg-red-50 text-red-700',
  resolved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  closed: 'border-slate-200 bg-slate-50 text-slate-600',
}

const STATUS_BADGE_CLASS = 'max-w-full justify-start truncate px-2.5 [&>span]:truncate'

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  urgent: 'border-red-200 bg-red-50 text-red-700',
  high:   'border-orange-200 bg-orange-50 text-orange-700',
  medium: 'border-blue-200 bg-blue-50 text-blue-700',
  low:    'border-slate-200 bg-slate-50 text-slate-600',
}

function formatDateTime(dateStr: string | null) {
  if (!dateStr) return { date: '—', time: null }

  const date = new Date(dateStr)

  return {
    date: date.toLocaleDateString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric',
    }),
    time: date.toLocaleTimeString('en-GB', {
      hour: '2-digit', minute: '2-digit',
    }),
  }
}

function formatStatus(status: TicketStatus) {
  return status.replace(/_/g, ' ')
}

function getVisiblePages(currentPage: number, totalPages: number) {
  const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1])

  return Array.from(pages)
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b)
}

const LIMIT = 20

export default function TicketsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [sheetOpen, setSheetOpen] = useState(false)

  const activeTab = parseStatusFilter(searchParams.get('status'))
  const page = parsePage(searchParams.get('page'))

  const { data, isLoading, isFetching, isError } = useQuery({
    queryKey: ['tickets', activeTab, page],
    queryFn: () =>
      api.tickets.list({
        status: activeTab === 'all' ? undefined : activeTab,
        page,
        limit: LIMIT,
      }),
    placeholderData: (previousData) => previousData,
  })

  function updateSearchParams(
    updates: { status?: StatusFilter; page?: number },
    options?: { replace?: boolean },
  ) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      const status = updates.status ?? parseStatusFilter(next.get('status'))
      const nextPage = updates.page ?? parsePage(next.get('page'))

      if (status === 'all') next.delete('status')
      else next.set('status', status)

      if (nextPage <= 1) next.delete('page')
      else next.set('page', String(nextPage))

      return next
    }, options)
  }

  function handleTabChange(value: string) {
    updateSearchParams({ status: value as StatusFilter, page: 1 })
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1
  const visiblePages = getVisiblePages(page, totalPages)
  const firstItem = data && data.total > 0 ? (page - 1) * data.limit + 1 : 0
  const lastItem = data ? Math.min(page * data.limit, data.total) : 0
  const hasTickets = Boolean(data?.data.length)

  useEffect(() => {
    if (data && page > totalPages) {
      updateSearchParams({ page: totalPages }, { replace: true })
    }
  }, [data, page, totalPages])

  function goToPage(nextPage: number) {
    updateSearchParams({ page: Math.min(totalPages, Math.max(1, nextPage)) })
  }

  return (
    <div className="min-w-0 bg-slate-50/60 px-4 py-5 text-left sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="!m-0 !text-2xl !font-semibold !tracking-tight text-foreground sm:!text-3xl">
              Tickets
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {data ? `${data.total} ${activeTab === 'all' ? 'total' : formatStatus(activeTab)}` : 'Loading queue'}
            </p>
          </div>
          <Button size="sm" onClick={() => setSheetOpen(true)}>
            + New Ticket
          </Button>

          {data && (
            <div className="rounded-md border bg-background px-3 py-2 text-sm text-muted-foreground shadow-sm">
              {data.total === 0 ? (
                'No tickets to show'
              ) : (
                <>
                  Showing <span className="font-medium text-foreground">{firstItem}-{lastItem}</span> of{' '}
                  <span className="font-medium text-foreground">{data.total}</span>
                </>
              )}
            </div>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="min-w-0">
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <TabsList
              variant="line"
              className="h-10 w-full min-w-max justify-start gap-5 border-b border-border bg-transparent p-0 text-muted-foreground"
            >
              {STATUS_TABS.map(({ value, label }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="h-10 flex-none rounded-none border-0 px-0 py-0 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 data-active:bg-transparent data-active:text-foreground data-active:shadow-none after:bottom-[-1px] after:h-0.5 after:rounded-full"
                >
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </Tabs>

        {isError && (
          <div className="rounded-md border border-destructive/20 bg-destructive/5 px-4 py-10 text-center text-sm text-destructive">
            Failed to load tickets.
          </div>
        )}

        {isLoading && (
          <div className="rounded-md border bg-background shadow-sm">
            {Array.from({ length: 7 }).map((_, index) => (
              <div key={index} className="flex gap-4 border-b p-4 last:border-b-0">
                <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-muted" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-40 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-full max-w-xl animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        )}

        {data && !isLoading && (
          <>
            <div className="hidden min-w-0 overflow-hidden rounded-md border bg-background shadow-sm md:block">
              <Table className="table-fixed">
                <colgroup>
                  <col className="w-[22%]" />
                  <col className="w-[30%]" />
                  <col className="w-[14%]" />
                  <col className="w-[14%]" />
                  <col className="w-[10%]" />
                  <col className="w-[10%]" />
                </colgroup>
                <TableHeader className="bg-slate-50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-5 text-xs font-semibold uppercase tracking-normal text-muted-foreground">
                      Customer
                    </TableHead>
                    <TableHead className="px-5 text-xs font-semibold uppercase tracking-normal text-muted-foreground">
                      Complaint
                    </TableHead>
                    <TableHead className="px-5 text-xs font-semibold uppercase tracking-normal text-muted-foreground">
                      Status
                    </TableHead>
                    <TableHead className="px-5 text-xs font-semibold uppercase tracking-normal text-muted-foreground">
                      Category
                    </TableHead>
                    <TableHead className="px-5 text-xs font-semibold uppercase tracking-normal text-muted-foreground">
                      Priority
                    </TableHead>
                    <TableHead className="px-5 text-xs font-semibold uppercase tracking-normal text-muted-foreground">
                      Date
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!hasTickets ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-14 text-center text-sm text-muted-foreground">
                        No tickets found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.data.map((ticket) => {
                      const tweetedAt = formatDateTime(ticket.tweeted_at)

                      return (
                        <TableRow
                          key={ticket.id}
                          className="cursor-pointer focus-within:bg-muted/50 hover:bg-slate-50"
                          onClick={() => navigate(`/tickets/${ticket.id}`)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault()
                              navigate(`/tickets/${ticket.id}`)
                            }
                          }}
                          role="button"
                          tabIndex={0}
                        >
                          <TableCell className="min-w-0 overflow-hidden px-5 py-4">
                            <div className="truncate text-sm font-medium text-foreground">
                              {ticket.customer.name}
                            </div>
                            <div className="mt-0.5 truncate text-xs text-muted-foreground">
                              {ticket.customer.twitter_handle}
                            </div>
                          </TableCell>
                          <TableCell className="min-w-0 px-5 py-4 text-sm text-muted-foreground whitespace-normal">
                            <p className="line-clamp-2 leading-5">{ticket.body}</p>
                          </TableCell>
                          <TableCell className="overflow-hidden px-5 py-4">
                            <Badge
                              className={`${STATUS_BADGE_CLASS} ${STATUS_COLORS[ticket.status]}`}
                              variant="outline"
                              title={formatStatus(ticket.status)}
                            >
                              <span>{formatStatus(ticket.status)}</span>
                            </Badge>
                          </TableCell>
                          <TableCell className="overflow-hidden px-5 py-4">
                            {ticket.category ? (
                              <span className="text-xs text-foreground">
                                {ticket.category.replace(/_/g, ' ')}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="overflow-hidden px-5 py-4">
                            {ticket.priority ? (
                              <Badge
                                className={`${STATUS_BADGE_CLASS} ${PRIORITY_COLORS[ticket.priority]}`}
                                variant="outline"
                              >
                                <span>{ticket.priority}</span>
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="px-5 py-4 text-sm text-muted-foreground">
                            <div className="leading-5">
                              <div className="whitespace-nowrap">{tweetedAt.date}</div>
                              {tweetedAt.time && (
                                <div className="mt-0.5 text-xs text-muted-foreground">
                                  {tweetedAt.time}
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="grid gap-3 md:hidden">
              {!hasTickets ? (
                <div className="rounded-md border bg-background px-4 py-14 text-center text-sm text-muted-foreground shadow-sm">
                  No tickets found.
                </div>
              ) : (
                data.data.map((ticket) => {
                  const tweetedAt = formatDateTime(ticket.tweeted_at)

                  return (
                    <button
                      key={ticket.id}
                      type="button"
                      className="min-w-0 rounded-md border bg-background p-4 text-left shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      onClick={() => navigate(`/tickets/${ticket.id}`)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-foreground">
                            {ticket.customer.name}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-muted-foreground">
                            {ticket.customer.twitter_handle}
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <Badge
                            className={`${STATUS_BADGE_CLASS} ${STATUS_COLORS[ticket.status]}`}
                            variant="outline"
                            title={formatStatus(ticket.status)}
                          >
                            <span>{formatStatus(ticket.status)}</span>
                          </Badge>
                          {ticket.priority && (
                            <Badge
                              className={`${STATUS_BADGE_CLASS} ${PRIORITY_COLORS[ticket.priority]}`}
                              variant="outline"
                            >
                              <span>{ticket.priority}</span>
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className="mt-3 line-clamp-3 text-sm leading-5 text-muted-foreground">
                        {ticket.body}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                        <span>{tweetedAt.time ? `${tweetedAt.date}, ${tweetedAt.time}` : tweetedAt.date}</span>
                        {ticket.category && (
                          <span className="text-foreground">{ticket.category.replace(/_/g, ' ')}</span>
                        )}
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            <div className="flex flex-col gap-3 rounded-md border bg-background px-3 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm text-muted-foreground">
                {data.total === 0 ? 'No results' : `Page ${page} of ${totalPages}`}
                {isFetching && !isLoading ? ' · Updating' : ''}
              </span>

              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(page - 1)}
                  disabled={page === 1 || isFetching}
                >
                  <ChevronLeft aria-hidden="true" />
                  Previous
                </Button>

                <div className="hidden items-center gap-1 sm:flex">
                  {visiblePages.map((pageNumber, index) => {
                    const previousPage = visiblePages[index - 1]
                    const showGap = previousPage && pageNumber - previousPage > 1

                    return (
                      <div key={pageNumber} className="flex items-center gap-1">
                        {showGap && (
                          <span className="px-1 text-sm text-muted-foreground">…</span>
                        )}
                        <Button
                          variant={pageNumber === page ? 'default' : 'outline'}
                          size="icon-sm"
                          onClick={() => goToPage(pageNumber)}
                          disabled={isFetching}
                          aria-label={`Go to page ${pageNumber}`}
                        >
                          {pageNumber}
                        </Button>
                      </div>
                    )
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(page + 1)}
                  disabled={page === totalPages || isFetching}
                >
                  Next
                  <ChevronRight aria-hidden="true" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <NewTicketSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  )
}
