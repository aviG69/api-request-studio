'use client'

import { useState } from 'react'
import { useHistory, useDeleteHistoryItem } from '@/hooks/use-history'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import {
  Search,
  Trash2,
  Clock,
  RefreshCw,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface RequestHistoryItem {
  id: string
  userId: string
  requestId: string | null
  workspaceId: string
  method: string
  url: string
  headers: unknown
  queryParams: unknown
  body: unknown
  bodyType: string
  auth: unknown
  statusCode: number | null
  statusText: string | null
  responseHeaders: unknown
  responseBody: string | null
  responseTime: number | null
  timing: unknown
  error: string | null
  createdAt: string
}

type HistoryStatus = 'all' | '2xx' | '3xx' | '4xx' | '5xx' | 'error'

interface HistoryListProps {
  workspaceId: string
}

const METHODS = ['all', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const

const STATUS_LABELS: Record<HistoryStatus, string> = {
  all: 'All statuses',
  '2xx': '2xx Success',
  '3xx': '3xx Redirect',
  '4xx': '4xx Client Error',
  '5xx': '5xx Server Error',
  error: 'Error',
}

export function HistoryList({ workspaceId }: HistoryListProps) {
  const [search, setSearch] = useState('')
  const [method, setMethod] = useState<'all' | 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS'>('all')
  const [status, setStatus] = useState<HistoryStatus>('all')
  const [limit, setLimit] = useState(20)
  const [offset, setOffset] = useState(0)

  const { data } = useHistory({
    workspaceId,
    search: search || undefined,
    method,
    status,
    limit,
    offset,
  })
  const deleteHistoryItem = useDeleteHistoryItem()

  const items: RequestHistoryItem[] = data?.items || []
  const total: number = data?.total || 0
  const currentLimit: number = data?.limit || limit
  const currentOffset: number = data?.offset || offset

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this history entry?')) return
    try {
      await deleteHistoryItem.mutateAsync(id)
    } catch {
      // ignore
    }
  }

  const statusColor = (statusCode: number | null) => {
    if (statusCode === null) return 'bg-muted text-muted-foreground'
    if (statusCode >= 200 && statusCode < 300) return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
    if (statusCode >= 300 && statusCode < 400) return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
    if (statusCode >= 400 && statusCode < 500) return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
    if (statusCode >= 500) return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
    return 'bg-muted text-muted-foreground'
  }

  const totalPages = Math.ceil(total / currentLimit)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">History</h1>
          <p className="text-muted-foreground text-sm">
            Request execution history for this workspace.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setOffset(0)
            }}
            placeholder="Search URL..."
            className="pl-9 h-9"
          />
        </div>
        <div>
          <Select value={method} onValueChange={setMethod as (value: string) => void}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Method" />
            </SelectTrigger>
            <SelectContent>
              {METHODS.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Select value={status} onValueChange={(v) => setStatus(v as HistoryStatus)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder={STATUS_LABELS[status]} />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STATUS_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key as HistoryStatus}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end gap-2">
          <span className="text-xs text-muted-foreground">Page size</span>
          <Select value={String(limit)} onValueChange={(v) => { setLimit(parseInt(v)); setOffset(0) }}>
            <SelectTrigger className="w-24">
              <SelectValue placeholder={String(limit)} />
            </SelectTrigger>
            <SelectContent>
              {[10, 20, 50, 100].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="text-left p-3 text-muted-foreground text-xs font-medium">Method</th>
              <th className="text-left p-3 text-muted-foreground text-xs font-medium">URL</th>
              <th className="text-left p-3 text-muted-foreground text-xs font-medium">Status</th>
              <th className="text-left p-3 text-muted-foreground text-xs font-medium">Time</th>
              <th className="text-left p-3 text-muted-foreground text-xs font-medium">At</th>
              <th className="text-right p-3 text-muted-foreground text-xs font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted-foreground">
                  <Clock className="h-10 w-10 mx-auto mb-3 opacity-50" />
                  <p>No history yet. Execute a request to see it here.</p>
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="border-b">
                  <td className="p-3">
                    <Badge className={cn('px-2 py-1 text-xs font-mono', {
                      GET: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
                      POST: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
                      PUT: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
                      PATCH: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
                      DELETE: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
                      HEAD: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
                      OPTIONS: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
                    }[item.method] || 'bg-muted text-muted-foreground')}>
                      {item.method}
                    </Badge>
                  </td>
                  <td className="p-3">
                    <div className="font-mono text-xs truncate max-w-xs" title={item.url}>
                      {item.url}
                    </div>
                    {item.error && (
                      <p className="text-xs text-destructive mt-1">{item.error}</p>
                    )}
                  </td>
                  <td className="p-3">
                    <span className={cn('px-2 py-0.5 rounded text-xs font-medium', statusColor(item.statusCode))}>
                      {item.statusCode ?? '-'}
                    </span>
                  </td>
                  <td className="p-3">
                    {item.responseTime !== null ? `${item.responseTime}ms` : '-'}
                  </td>
                  <td className="p-3">
                    <span className="text-xs text-muted-foreground font-mono">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </td>
                  <td className="p-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(item.id)}
                      className="h-8 w-8 p-0 text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {total > 0 && (
        <div className="flex items-center justify-between p-4 border-t bg-muted/50">
          <p className="text-sm text-muted-foreground">
            Showing {currentOffset + 1}–{Math.min(currentOffset + currentLimit, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOffset(Math.max(0, currentOffset - currentLimit))}
              disabled={currentOffset === 0}
            >
              Prev
            </Button>
            <span className="text-xs text-muted-foreground">
              Page {Math.floor(currentOffset / currentLimit) + 1} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOffset(currentOffset + currentLimit)}
              disabled={currentOffset + currentLimit >= total}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
