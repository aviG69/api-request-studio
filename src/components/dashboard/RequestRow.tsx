'use client'

import { useState } from 'react'
import { useUpdateRequest, useDeleteRequest } from '@/hooks/use-collections'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Trash2, Save, Edit2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreVertical } from 'lucide-react'
import type { Request } from '@/types/collection'

interface RequestRowProps {
  request: Request
  workspaceSlug: string
  collectionId: string
  onRequestChange: () => void
}

export function RequestRow({ request, workspaceSlug, collectionId, onRequestChange }: RequestRowProps) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(request.name)
  const [url, setUrl] = useState(request.url)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const updateRequest = useUpdateRequest()
  const deleteRequest = useDeleteRequest()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim() || !url.trim()) return
    try {
      await updateRequest.mutateAsync({
        id: request.id,
        data: { name: name.trim(), url: url.trim() },
      })
      setEditing(false)
      onRequestChange()
    } catch {
      setError('Failed to update request.')
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this request?')) return
    try {
      await deleteRequest.mutateAsync(request.id)
      onRequestChange()
    } catch {
      setError('Failed to delete request.')
    }
  }

  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-card p-3 hover:bg-accent transition-colors group">
      {editing ? (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 flex-1">
            <div className="flex-1 space-y-2">
              <Label className="sr-only">Request name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                defaultValue={request.name}
                placeholder="Request name"
              />
            </div>
            <div className="flex-1 space-y-2">
              <Label className="sr-only">Request URL</Label>
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                defaultValue={request.url}
                placeholder="https://api.example.com/endpoint"
              />
            </div>
            <Button type="submit" className="w-auto">
              <Save className="mr-2 h-4 w-4" />
              Save
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditing(false)
                setName(request.name)
                setUrl(request.url)
              }}
              className="w-auto"
            >
              Cancel
            </Button>
          </form>
          {error && (
            <span className="text-sm text-destructive">{error}</span>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={[
                'text-xs font-mono font-medium px-2 py-0.5 rounded shrink-0',
                {
                  GET: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
                  POST: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
                  PUT: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
                  PATCH: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
                  DELETE: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
                  HEAD: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
                  OPTIONS: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
                }[request.method] || 'bg-muted text-muted-foreground',
              ].join(' ')}
            >
              {request.method}
            </span>
            <a
              href={`/w/${workspaceSlug}/collection/${collectionId}/request/${request.id}`}
              className="flex items-center gap-2 overflow-hidden"
            >
              <h3 className="font-medium truncate max-w-md">{request.name}</h3>
            </a>
            {request.url && (
              <p className="text-xs text-muted-foreground truncate max-w-xs">{request.url}</p>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => {
                setEditing(true)
                setName(request.name)
                setUrl(request.url)
              }}>
                <Edit2 className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive" onClick={() => setDeleteDialogOpen(true)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {deleteDialogOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setDeleteDialogOpen(false)}>
              <div className="bg-card p-4 rounded-lg border border-border shadow-lg w-64" onClick={(e) => e.stopPropagation()}>
                <h3 className="font-medium mb-2">Delete request?</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  This action cannot be undone.
                </p>
                <div className="flex flex-row-reverse gap-2">
                  <Button variant="outline" size="sm" onClick={() => setDeleteDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button variant="destructive" size="sm" onClick={handleDelete}>
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
