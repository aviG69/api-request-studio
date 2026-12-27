'use client'

import { useState } from 'react'
import { useEnvironments, useUpdateEnvironment, useDeleteEnvironment } from '@/hooks/use-environments'
import { useEnvironmentVariables, useCreateEnvironmentVariable, useUpdateEnvironmentVariable, useDeleteEnvironmentVariable } from '@/hooks/use-environments'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Menu,
  Trash2,
  Save,
  Edit2,
  Plus,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { EnvironmentVariable } from '@/types/environment'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'

interface Environment {
  id: string
  name: string
  isActive: boolean
  variables: Array<{
    id: string
    key: string
    value: string
    type: 'DEFAULT' | 'SECRET'
    description: string | null
  }>
}

interface EnvironmentListProps {
  workspaceId: string
  environments: Environment[]
}

export function EnvironmentList({ workspaceId, environments }: EnvironmentListProps) {
  const [activeEnvId, setActiveEnvId] = useState<string | null>(null)
  const [editingEnv, setEditingEnv] = useState<string | null>(null)
  const [envName, setEnvName] = useState('')
  const [envVarsOpen, setEnvVarsOpen] = useState<string | null>(null)
  const [envVarKey, setEnvVarKey] = useState('')
  const [envVarValue, setEnvVarValue] = useState('')
  const [envVarType, setEnvVarType] = useState<'DEFAULT' | 'SECRET'>('DEFAULT')
  const [envVarDesc, setEnvVarDesc] = useState('')
  const [envVarEditingId, setEnvVarEditingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const { data, refetch } = useEnvironments(workspaceId)
  const envs: Environment[] = data || environments
  const updateEnvironment = useUpdateEnvironment()
  const deleteEnvironment = useDeleteEnvironment()

  const activeEnv = envs.find((e) => e.isActive)
  const selectedEnv = envs.find((e) => e.id === activeEnvId) || activeEnv

  const { data: variables, refetch: refetchVariables } = useEnvironmentVariables(selectedEnv?.id || '')
  const createEnvVar = useCreateEnvironmentVariable()
  const updateEnvVar = useUpdateEnvironmentVariable()
  const deleteEnvVar = useDeleteEnvironmentVariable()

  const handleSetActive = async (envId: string) => {
    try {
      await updateEnvironment.mutateAsync({ id: envId, data: { isActive: true } })
      setActiveEnvId(envId)
      await refetch()
    } catch {
      setError('Failed to set active environment.')
    }
  }

  const handleEditEnv = (env: Environment) => {
    setEditingEnv(env.id)
    setEnvName(env.name)
  }

  const handleSaveEnv = async (envId: string) => {
    if (!envName.trim()) return
    try {
      await updateEnvironment.mutateAsync({ id: envId, data: { name: envName.trim() } })
      setEditingEnv(null)
      setEnvName('')
      await refetch()
    } catch {
      setError('Failed to update environment.')
    }
  }

  const handleDeleteEnv = async (envId: string) => {
    if (!window.confirm('Delete this environment? This cannot be undone.')) return
    try {
      await deleteEnvironment.mutateAsync(envId)
      await refetch()
    } catch {
      setError('Failed to delete environment.')
    }
  }

  const handleCreateVar = async () => {
    if (!envVarKey.trim() || !selectedEnv) return
    try {
      await createEnvVar.mutateAsync({
        environmentId: selectedEnv.id,
        data: {
          key: envVarKey.trim(),
          value: envVarValue,
          type: envVarType,
          description: envVarDesc.trim() || undefined,
        },
      })
      setEnvVarKey('')
      setEnvVarValue('')
      setEnvVarDesc('')
      await refetchVariables()
    } catch {
      setError('Failed to create variable.')
    }
  }

  const handleUpdateVar = async (variableId: string) => {
    if (!envVarKey.trim()) return
    try {
      await updateEnvVar.mutateAsync({
        environmentId: selectedEnv!.id,
        variableId,
        data: {
          key: envVarKey.trim(),
          value: envVarValue,
          type: envVarType,
          description: envVarDesc.trim() || undefined,
        },
      })
      setEnvVarEditingId(null)
      setEnvVarKey('')
      setEnvVarValue('')
      setEnvVarDesc('')
      setEnvVarType('DEFAULT')
      await refetchVariables()
    } catch {
      setError('Failed to update variable.')
    }
  }

  const handleDeleteVar = async (variableId: string) => {
    if (!window.confirm('Delete this variable?')) return
    if (!selectedEnv) return
    try {
      await deleteEnvVar.mutateAsync({ environmentId: selectedEnv.id, variableId })
      await refetchVariables()
    } catch {
      setError('Failed to delete variable.')
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-md bg-destructive/10 border border-destructive/50 text-sm text-destructive">
          {error}
        </div>
      )}

      <Tabs defaultValue="list" className="w-full">
        <TabsList className="w-full grid w-full grid-cols-2">
          <TabsTrigger value="list">Environments</TabsTrigger>
          <TabsTrigger value="variables">Variables</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="h-full p-0 border-b">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-muted-foreground">
                  <th className="text-left p-3">Name</th>
                  <th className="text-left p-3">Status</th>
                  <th className="text-left p-3">Variables</th>
                  <th className="text-right p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {envs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-4 text-center text-muted-foreground">
                      No environments yet. Create your first environment above.
                    </td>
                  </tr>
                ) : (
                  envs.map((env) => {
                    const isEditing = editingEnv === env.id
                    const isActive = env.isActive
                    return (
                      <tr
                        key={env.id}
                        className={cn('border-b', isActive && 'bg-accent/50')}
                      >
                        <td className="p-3">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <Input
                                value={envName}
                                onChange={(e) => setEnvName(e.target.value)}
                                className="h-8 text-sm"
                                autoFocus
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleSaveEnv(env.id)}
                                disabled={!envName.trim()}
                              >
                                <Save className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{env.name}</span>
                              <Button variant="ghost" size="sm" onClick={() => handleEditEnv(env)}>
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={isActive}
                              onCheckedChange={() => handleSetActive(env.id)}
                              disabled={isActive}
                            />
                            <span className="text-xs font-medium">
                              {isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </td>
                        <td className="p-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEnvVarsOpen(env.id)}
                            className="w-full justify-start"
                          >
                            {env.variables.length} variable{env.variables.length !== 1 ? 's' : ''}
                          </Button>
                        </td>
                        <td className="p-3">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <Menu className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleSetActive(env.id)}
                                disabled={isActive}
                              >
                                Set as active
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteEnv(env.id)}>
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="variables" className="h-full p-0">
          {selectedEnv ? (
            <div className="flex flex-col h-full">
              <div className="p-4 border-b bg-muted/50 flex items-center justify-between">
                <div>
                  <h3 className="font-medium">{selectedEnv.name} variables</h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedEnv.isActive ? 'Active environment' : 'Inactive environment'}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setEnvVarsOpen(selectedEnv.id)}>
                  <Plus className="h-3.5 w-3.5" /> Add variable
                </Button>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-muted-foreground">
                      <th className="text-left p-3">Key</th>
                      <th className="text-left p-3">Value</th>
                      <th className="text-left p-3">Type</th>
                      <th className="text-right p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(variables || []).length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-muted-foreground">
                          No variables yet. Add your first variable above.
                        </td>
                      </tr>
                    ) : (
                      (variables || []).map((variable: EnvironmentVariable) => {
                        const isEditing = envVarEditingId === variable.id
                        return (
                          <tr key={variable.id} className="border-b">
                            <td className="p-3">
                              {isEditing ? (
                                <Input
                                  value={envVarKey}
                                  onChange={(e) => setEnvVarKey(e.target.value)}
                                  className="h-8 text-sm"
                                  autoFocus
                                />
                              ) : (
                                <span className="font-mono text-sm">{variable.key}</span>
                              )}
                            </td>
                            <td className="p-3">
                              {isEditing ? (
                                <Input
                                  value={envVarValue}
                                  onChange={(e) => setEnvVarValue(e.target.value)}
                                  className="h-8 text-sm"
                                />
                              ) : (
                                <span className={cn('text-sm', variable.type === 'SECRET' && 'text-muted-foreground')}>
                                  {variable.type === 'SECRET' ? '••••••••' : variable.value}
                                </span>
                              )}
                            </td>
                            <td className="p-3">
                              {isEditing ? (
                                <Select
                                  value={envVarType}
                                  onValueChange={setEnvVarType as (value: string) => void}
                                >
                                  <SelectTrigger className="h-8 w-24">
                                    <SelectValue placeholder={envVarType} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="DEFAULT">Default</SelectItem>
                                    <SelectItem value="SECRET">Secret</SelectItem>
                                  </SelectContent>
                                </Select>
                              ) : (
                                <Badge variant={variable.type === 'SECRET' ? 'secondary' : 'default'}>
                                  {variable.type}
                                </Badge>
                              )}
                            </td>
                            <td className="p-3">
                              {isEditing ? (
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleUpdateVar(variable.id)}
                                    className="h-8 px-2"
                                  >
                                    <Save className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setEnvVarEditingId(null)
                                      setEnvVarKey('')
                                      setEnvVarValue('')
                                      setEnvVarDesc('')
                                      setEnvVarType('DEFAULT')
                                    }}
                                    className="h-8 w-8 p-0"
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setEnvVarEditingId(variable.id)
                                      setEnvVarKey(variable.key)
                                      setEnvVarValue(variable.value)
                                      setEnvVarType(variable.type)
                                      setEnvVarDesc(variable.description || '')
                                    }}
                                    className="h-8 w-8 p-0"
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteVar(variable.id)}
                                    className="h-8 w-8 p-0 text-destructive"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              Select an environment to manage variables.
            </div>
          )}
        </TabsContent>
      </Tabs>

      {envVarsOpen !== null && (
        <Dialog open={envVarsOpen !== null} onOpenChange={(open) => setEnvVarsOpen(open ? null : null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Variable</DialogTitle>
              <DialogDescription>
                Add a variable to {selectedEnv?.name || 'this environment'}.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); handleCreateVar() }} className="pt-4 space-y-3">
              <div className="space-y-2">
                <Label htmlFor="env-var-key">Key</Label>
                <Input
                  id="env-var-key"
                  value={envVarKey}
                  onChange={(e) => setEnvVarKey(e.target.value)}
                  placeholder="e.g. API_BASE_URL"
                  disabled={!!envVarEditingId}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="env-var-value">Value</Label>
                <Input
                  id="env-var-value"
                  value={envVarValue}
                  onChange={(e) => setEnvVarValue(e.target.value)}
                  placeholder="e.g. https://api.example.com"
                  type={envVarType === 'SECRET' ? 'password' : 'text'}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label htmlFor="env-var-type">Type</Label>
                  <Select value={envVarType} onValueChange={setEnvVarType as (value: string) => void}>
                    <SelectTrigger>
                      <SelectValue placeholder={envVarType} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DEFAULT">Default</SelectItem>
                      <SelectItem value="SECRET">Secret</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="env-var-desc">Description</Label>
                  <Input
                    id="env-var-desc"
                    value={envVarDesc}
                    onChange={(e) => setEnvVarDesc(e.target.value)}
                    placeholder="Description (optional)"
                  />
                </div>
              </div>
              <Button type="submit" disabled={!envVarKey.trim()}>
                Add variable
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
