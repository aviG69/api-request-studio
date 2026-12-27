'use client'

import { useState } from 'react'
import { useCreateWorkspace } from '@/hooks/use-workspaces'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function CreateWorkspaceForm() {
  const router = useRouter()
  const createWorkspace = useCreateWorkspace()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim()) return

    setIsCreating(true)
    try {
      const workspace = await createWorkspace.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
      })
      router.push(`/w/${workspace.slug}`)
    } catch {
      setError('Failed to create workspace. Please try again.')
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <section className="rounded-lg border border-border bg-card p-6">
      <h2 className="text-lg font-semibold mb-4">Create workspace</h2>
      {error && (
        <div className="mb-4 p-3 rounded-md bg-destructive/10 border border-destructive/50 text-sm text-destructive">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="workspace-name">Name</Label>
          <Input
            id="workspace-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Acme Corp"
            disabled={isCreating}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="workspace-description">Description (optional)</Label>
          <Input
            id="workspace-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Acme engineering workspace"
            disabled={isCreating}
          />
        </div>
        <Button type="submit" disabled={isCreating || !name.trim()}>
          {isCreating ? 'Creating...' : 'Create workspace'}
        </Button>
      </form>
    </section>
  )
}
