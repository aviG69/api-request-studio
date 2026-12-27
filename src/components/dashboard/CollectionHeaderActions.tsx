'use client'

import { useState } from 'react'
import { useUpdateCollection, useDeleteCollection, useCollection } from '@/hooks/use-collections'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Trash2, Save, Edit2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import type { Collection } from '@/types/collection'

interface CollectionHeaderActionsProps {
  collection: Collection
}

export function CollectionHeaderActions({ collection }: CollectionHeaderActionsProps) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(collection.name)
  const [description, setDescription] = useState(collection.description || '')
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { refetch } = useCollection(collection.id)
  const updateCollection = useUpdateCollection()
  const deleteCollection = useDeleteCollection()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await updateCollection.mutateAsync({
        id: collection.id,
        data: {
          name: name.trim() || undefined,
          description: description.trim() || null,
        },
      })
      setEditing(false)
      await refetch()
    } catch {
      setError('Failed to update collection.')
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this collection? All requests inside will be deleted too.')) return
    try {
      await deleteCollection.mutateAsync(collection.id)
      router.push(`/w/${collection.workspaceId}`)
    } catch {
      setError('Failed to delete collection.')
    }
  }

  return (
    <section className="rounded-lg border border-border bg-card p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {editing ? (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto flex-1">
            <div className="flex-1 space-y-2">
              <Label htmlFor="collection-edit-name">Name</Label>
              <Input
                id="collection-edit-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                defaultValue={collection.name}
              />
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="collection-edit-desc">Description</Label>
              <Textarea
                id="collection-edit-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                defaultValue={collection.description || ''}
                className="h-24"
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
                setName(collection.name)
                setDescription(collection.description || '')
              }}
              className="w-auto"
            >
              Cancel
            </Button>
          </form>
        ) : (
          <>
            <div>
              <h1 className="text-2xl font-bold">{collection.name}</h1>
              {collection.description && (
                <p className="text-muted-foreground text-sm">{collection.description}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => {
                setEditing(true)
                setName(collection.name)
                setDescription(collection.description || '')
              }}>
                <Edit2 className="mr-2 h-4 w-4" />
                Edit
              </Button>
              <Button variant="outline" size="sm" onClick={() => setDeleteDialogOpen(true)}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            </div>
          </>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-md bg-destructive/10 border border-destructive/50 text-sm text-destructive">
          {error}
        </div>
      )}

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete collection?</DialogTitle>
            <DialogDescription>
              This will permanently delete the collection and all its requests. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-row-reverse gap-2 pt-4">
            <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete collection
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
