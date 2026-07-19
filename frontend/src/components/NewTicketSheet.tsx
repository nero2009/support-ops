import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/src/lib/api'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'

interface ParsedTicket {
  name: string
  twitter_handle: string
  body: string
  tweeted_at: string | null
}

// Parse format:
// Complainer Name: Didi (@013Didi)
// Date & Time: 26-06-26:03:44
// Extracted Complaint: "..."
//TODO: write tests for this function
function parsePiggyVestFormat(raw: string): ParsedTicket | null {
  const nameMatch = raw.match(/Complainer Name:\s*(.+?)\s*\((@\S+)\)/i)
  const dateMatch = raw.match(/Date & Time:\s*(\d{2})-(\d{2})-(\d{2}):(\d{2}):(\d{2})/i)
  const bodyMatch = raw.match(/Extracted Complaint:\s*"?([\s\S]+?)(?:"?\s*)?$/i)

  if (!nameMatch || !bodyMatch) return null

  const [, name, handle] = nameMatch
  const body = bodyMatch[1].trim().replace(/^"|"$/g, '').trim()

  let tweeted_at: string | null = null
  if (dateMatch) {
    const [, day, month, year, hour, minute] = dateMatch
    tweeted_at = `20${year}-${month}-${day}T${hour}:${minute}:00Z`
  }

  return { name: name.trim(), twitter_handle: handle, body, tweeted_at }
}

function isoToLocalDatetime(iso: string | null): string {
  if (!iso) return ''
  // datetime-local input expects YYYY-MM-DDTHH:MM
  return iso.slice(0, 16)
}

function localDatetimeToIso(local: string): string | null {
  if (!local) return null
  return new Date(local).toISOString()
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function NewTicketSheet({ open, onOpenChange }: Props) {
  const queryClient = useQueryClient()
  const [raw, setRaw] = useState('')
  const [parsed, setParsed] = useState<ParsedTicket | null>(null)
  const [parseError, setParseError] = useState(false)

  // Editable fields (populated after parse, editable before submit)
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [body, setBody] = useState('')
  const [tweetedAt, setTweetedAt] = useState('')

  function handleRawChange(value: string) {
    setRaw(value)
    if (!value.trim()) {
      setParsed(null)
      setParseError(false)
      return
    }
    const result = parsePiggyVestFormat(value)
    if (result) {
      setParsed(result)
      setParseError(false)
      setName(result.name)
      setHandle(result.twitter_handle)
      setBody(result.body)
      setTweetedAt(isoToLocalDatetime(result.tweeted_at))
    } else {
      setParsed(null)
      setParseError(true)
    }
  }

  const mutation = useMutation({
    mutationFn: () =>
      api.tickets.create({
        name,
        twitter_handle: handle,
        body,
        tweeted_at: tweetedAt ? localDatetimeToIso(tweetedAt) : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] })
      handleClose()
    },
  })

  function handleClose() {
    onOpenChange(false)
    setRaw('')
    setParsed(null)
    setParseError(false)
    setName('')
    setHandle('')
    setBody('')
    setTweetedAt('')
    mutation.reset()
  }

  const canSubmit = name.trim() && handle.startsWith('@') && body.trim()

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader className="mb-5">
          <SheetTitle>Add Test Ticket</SheetTitle>
        </SheetHeader>

        <div className="space-y-5">
          {/* Paste area */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Paste scraped ticket</label>
            <Textarea
              placeholder={`Complainer Name: Didi (@013Didi)\nDate & Time: 26-06-26:03:44\nExtracted Complaint: "Piggy, what is happening..."`}
              value={raw}
              onChange={(e) => handleRawChange(e.target.value)}
              rows={6}
              className="font-mono text-xs"
            />
            {raw.trim() && (
              <p className={`text-xs ${parseError ? 'text-destructive' : 'text-emerald-600'}`}>
                {parseError ? '⚠ Could not parse — check format or fill fields manually below' : '✓ Parsed'}
              </p>
            )}
          </div>

          {/* Editable fields — always visible, populated after parse */}
          <div className="space-y-3 rounded-md border p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Review & edit</p>

            <div className="space-y-1">
              <label className="text-xs font-medium">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sandra Okorie"
                className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Twitter handle</label>
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@Earnwithsandra8"
                className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Tweeted at</label>
              <input
                type="datetime-local"
                value={tweetedAt}
                onChange={(e) => setTweetedAt(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Complaint</label>
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Complaint text…"
                rows={4}
              />
            </div>
          </div>

          {mutation.isError && (
            <p className="text-sm text-destructive">
              {mutation.error instanceof Error ? mutation.error.message : 'Something went wrong.'}
            </p>
          )}

          <div className="flex gap-2 justify-end pt-1">
            <Button variant="outline" onClick={handleClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button
              onClick={() => mutation.mutate()}
              disabled={!canSubmit || mutation.isPending}
            >
              {mutation.isPending ? 'Creating…' : 'Create Ticket'}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
