'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

type HistoryStatus = 'all' | '2xx' | '3xx' | '4xx' | '5xx' | 'error'

const api = {
  history: {
    list: (params: {
      workspaceId: string
      search?: string
      method?: string
      status?: HistoryStatus
      limit?: number
      offset?: number
    }) => {
      const searchParams = new URLSearchParams()
      searchParams.set('workspaceId', params.workspaceId)
      if (params.search) searchParams.set('search', params.search)
      if (params.method && params.method !== 'all') searchParams.set('method', params.method)
      if (params.status && params.status !== 'all') searchParams.set('status', params.status)
      searchParams.set('limit', String(params.limit ?? 20))
      searchParams.set('offset', String(params.offset ?? 0))
      return fetch(`/api/history?${searchParams.toString()}`).then((res) => res.json())
    },
    delete: (id: string) =>
      fetch(`/api/history?id=${id}`, { method: 'DELETE' }).then((res) => res.json()),
  },
}

export function useHistory(params: {
  workspaceId: string
  search?: string
  method?: string
  status?: HistoryStatus
  limit?: number
  offset?: number
}) {
  return useQuery({
    queryKey: ['history', params.workspaceId, params.search, params.method, params.status, params.limit, params.offset],
    queryFn: () => api.history.list(params),
    enabled: !!params.workspaceId,
  })
}

export function useDeleteHistoryItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.history.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['history'] })
    },
  })
}
