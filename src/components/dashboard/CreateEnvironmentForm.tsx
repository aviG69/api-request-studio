'use client'

import { useState } from 'react'
import { useCreateEnvironment, useEnvironments } from '@/hooks/use-environments'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface CreateEnvironmentFormProps {
  workspaceId: string
}

export function CreateEnvironmentForm({ workspaceId }: CreateEnvironmentFormProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const createEnvironment = useCreateEnvironment()
  const { refetch } = useEnvironments(workspaceId)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim()) return

    setIsCreating(true)
    try {
      await createEnvironment.mutateAsync({ name: name.trim(), workspaceId })
      setName('')
      await refetch()
    } catch {
      setError('Failed to create environment. Please try again.')
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <section className="rounded-lg border border-border bg-card p-6">
      <h2 className="text-lg font-semibold mb-4">Create environment</h2>
      {error && (
        <div className="mb-4 p-3 rounded-md bg-destructive/10 border border-destructive/50 text-sm text-destructive">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex items-end gap-3">
        <div className="flex flex-col space-y-2">
          <Label htmlFor="environment-name">Name</Label>
          <Input
            id="environment-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Production"
            disabled={isCreating}
          />
        </div>
        <Button type="submit" disabled={isCreating || !name.trim()}>
          {isCreating ? 'Creating...' : 'Create environment'}
        </Button>
      </form>
    </section>
  )
}
