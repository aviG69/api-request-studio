'use client'

import { useState } from 'react'
import { useCreateRequest } from '@/hooks/use-collections'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface CreateRequestFormProps {
  workspaceSlug: string
  collectionId: string
}

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS'

const METHODS: RequestMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

export function CreateRequestForm({ workspaceSlug, collectionId }: CreateRequestFormProps) {
  const router = useRouter()
  const createRequest = useCreateRequest()
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [method, setMethod] = useState<RequestMethod>('GET')
  const [error, setError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim() || !url.trim()) return

    setIsCreating(true)
    try {
      const request = await createRequest.mutateAsync({
        name: name.trim(),
        method,
        url: url.trim(),
        collectionId,
        bodyType: 'NONE',
        headers: [],
        queryParams: [],
      })
      setName('')
      setUrl('')
      router.push(`/w/${workspaceSlug}/collection/${collectionId}/request/${request.id}`)
    } catch {
      setError('Failed to create request. Please try again.')
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 items-end">
      <div className="flex-1">
        <Label className="sr-only">Request name</Label>
        <Input
          id="request-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Request name"
          disabled={isCreating}
        />
      </div>
      <div className="flex-1">
        <Label className="sr-only">Request URL</Label>
        <Input
          id="request-url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://api.example.com/endpoint"
          disabled={isCreating}
        />
      </div>
      <Select
        onValueChange={(value) => setMethod(value as RequestMethod)}
        defaultValue="GET"
        disabled={isCreating}
      >
        <SelectTrigger className="w-[110px]">
          <SelectValue placeholder={method} />
        </SelectTrigger>
        <SelectContent>
          {METHODS.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" disabled={isCreating || !name.trim() || !url.trim()}>
        {isCreating ? 'Creating...' : 'Create request'}
      </Button>
      {error && (
        <span className="text-sm text-destructive ml-2">{error}</span>
      )}
    </form>
  )
}
