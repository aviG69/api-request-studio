'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { EnvironmentVariable } from '@/types/environment'

const api = {
  environments: {
    list: (workspaceId: string) =>
      fetch(`/api/environments?workspaceId=${workspaceId}`).then((res) => res.json()),
    get: (id: string) => fetch(`/api/environments/${id}`).then((res) => res.json()),
    create: (data: { name: string; workspaceId: string }) =>
      fetch('/api/environments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then((res) => res.json()),
    update: (id: string, data: { name?: string; isActive?: boolean }) =>
      fetch(`/api/environments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then((res) => res.json()),
    delete: (id: string) =>
      fetch(`/api/environments/${id}`, { method: 'DELETE' }).then((res) => res.json()),
  },
  environmentVariables: {
    list: (environmentId: string) =>
      fetch(`/api/environments/${environmentId}/variables`).then((res) => res.json()),
    create: (environmentId: string, data: { key: string; value: string; type: 'DEFAULT' | 'SECRET'; description?: string }) =>
      fetch(`/api/environments/${environmentId}/variables`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then((res) => res.json()),
    update: (environmentId: string, variableId: string, data: Partial<EnvironmentVariable>) =>
      fetch(`/api/environments/${environmentId}/variables/${variableId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then((res) => res.json()),
    delete: (environmentId: string, variableId: string) =>
      fetch(`/api/environments/${environmentId}/variables/${variableId}`, {
        method: 'DELETE',
      }).then((res) => res.json()),
  },
}

export function useEnvironments(workspaceId: string) {
  return useQuery({
    queryKey: ['environments', workspaceId],
    queryFn: () => api.environments.list(workspaceId),
    enabled: !!workspaceId,
  })
}

export function useEnvironment(id: string) {
  return useQuery({
    queryKey: ['environment', id],
    queryFn: () => api.environments.get(id),
    enabled: !!id,
  })
}

export function useCreateEnvironment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ workspaceId, name }: { workspaceId: string; name: string }) =>
      api.environments.create({ name, workspaceId }),
    onSuccess: (_, { workspaceId }) => {
      queryClient.invalidateQueries({ queryKey: ['environments', workspaceId] })
    },
  })
}

export function useUpdateEnvironment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: { name?: string; isActive?: boolean }
    }) => api.environments.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['environments'] })
    },
  })
}

export function useDeleteEnvironment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.environments.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['environments'] })
    },
  })
}

export function useEnvironmentVariables(environmentId: string) {
  return useQuery({
    queryKey: ['environment', environmentId, 'variables'],
    queryFn: () => api.environmentVariables.list(environmentId),
    enabled: !!environmentId,
  })
}

export function useCreateEnvironmentVariable() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      environmentId,
      data,
    }: {
      environmentId: string
      data: { key: string; value: string; type: 'DEFAULT' | 'SECRET'; description?: string }
    }) => api.environmentVariables.create(environmentId, data),
    onSuccess: (_, { environmentId }) => {
      queryClient.invalidateQueries({
        queryKey: ['environment', environmentId, 'variables'],
      })
    },
  })
}

export function useUpdateEnvironmentVariable() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      environmentId,
      variableId,
      data,
    }: {
      environmentId: string
      variableId: string
      data: Partial<EnvironmentVariable>
    }) => api.environmentVariables.update(environmentId, variableId, data),
    onSuccess: (_, { environmentId }) => {
      queryClient.invalidateQueries({
        queryKey: ['environment', environmentId, 'variables'],
      })
    },
  })
}

export function useDeleteEnvironmentVariable() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      environmentId,
      variableId,
    }: {
      environmentId: string
      variableId: string
    }) => api.environmentVariables.delete(environmentId, variableId),
    onSuccess: (_, { environmentId }) => {
      queryClient.invalidateQueries({
        queryKey: ['environment', environmentId, 'variables'],
      })
    },
  })
}
