'use client'

import { useState } from 'react'
import { useUpdateWorkspace, useDeleteWorkspace, useWorkspace } from '@/hooks/use-workspaces'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Trash2, Save } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'

interface WorkspaceSettingsFormProps {
  workspaceId: string
}

export function WorkspaceSettingsForm({ workspaceId }: WorkspaceSettingsFormProps) {
  const { data: workspace, isLoading } = useWorkspace(workspaceId)
  const updateWorkspace = useUpdateWorkspace()
  const deleteWorkspace = useDeleteWorkspace()
  const router = useRouter()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (isLoading) {
    return <div className="text-muted-foreground">Loading workspace...</div>
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsUpdating(true)
    try {
      await updateWorkspace.mutateAsync({
        id: workspaceId,
        data: {
          name: name.trim() || undefined,
          description: description.trim() || null,
        },
      })
    } catch {
      setError('Failed to update workspace.')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this workspace? This cannot be undone and will delete all collections, requests, and environments.')) return
    try {
      await deleteWorkspace.mutateAsync(workspaceId)
      router.push('/settings')
    } catch {
      setError('Failed to delete workspace.')
    }
  }

  return (
    <section className="rounded-lg border border-border bg-card p-6 space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-2">Workspace settings</h2>
        <p className="text-sm text-muted-foreground">
          Update workspace details or delete the workspace.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-destructive/10 border border-destructive/50 text-sm text-destructive">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="workspace-name">Name</Label>
          <Input
            id="workspace-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            defaultValue={workspace?.name || ''}
            disabled={isUpdating}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="workspace-description">Description</Label>
          <Textarea
            id="workspace-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            defaultValue={workspace?.description || ''}
            disabled={isUpdating}
            className="h-32"
          />
        </div>
        <Button type="submit" disabled={isUpdating}>
          <Save className="mr-2 h-4 w-4" />
          {isUpdating ? 'Updating...' : 'Update workspace'}
        </Button>
      </form>

      <div className="border-t pt-4">
        <Button
          variant="destructive"
          onClick={() => setDeleteDialogOpen(true)}
          disabled={isUpdating}
          className="w-full justify-start gap-2"
        >
          <Trash2 className="h-4 w-4" />
          Delete workspace
        </Button>
      </div>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete workspace?</DialogTitle>
            <DialogDescription>
              This will permanently delete the workspace and all its collections, requests, environments, and members. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-row-reverse gap-2 pt-4">
            <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isUpdating}>
              {isUpdating ? 'Deleting...' : 'Delete workspace'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
