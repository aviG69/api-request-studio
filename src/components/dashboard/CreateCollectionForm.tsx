'use client'

import { useState } from 'react'
import { useCreateCollection } from '@/hooks/use-collections'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface CreateCollectionFormProps {
  workspaceId: string
}

export function CreateCollectionForm({ workspaceId }: CreateCollectionFormProps) {
  const router = useRouter()
  const createCollection = useCreateCollection()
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
      await createCollection.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        workspaceId,
      })
      setName('')
      setDescription('')
      router.refresh()
    } catch {
      setError('Failed to create collection. Please try again.')
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <Label className="sr-only">Collection name</Label>
      <Input
        id="collection-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="New collection name"
        disabled={isCreating}
        className="max-w-[260px]"
      />
      <Label className="sr-only">Collection description</Label>
      <Input
        id="collection-description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description (optional)"
        disabled={isCreating}
        className="max-w-[260px]"
      />
      <Button type="submit" disabled={isCreating || !name.trim()}>
        {isCreating ? 'Creating...' : 'Create collection'}
      </Button>
      {error && (
        <span className="text-sm text-destructive ml-2">{error}</span>
      )}
    </form>
  )
}
