'use client'

import { useState } from 'react'
import { useWorkspaceInvitations, useCreateInvitation, useDeleteInvitation } from '@/hooks/use-workspaces'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Trash2, Send, Mail } from 'lucide-react'
import { cn } from '@/lib/utils'

type MemberRole = 'ADMIN' | 'EDITOR' | 'VIEWER'

interface Invitation {
  id: string
  email: string
  role: MemberRole
  token: string
  expiresAt: string
  createdAt: string
  workspace: {
    id: string
    name: string
    slug: string
  }
}

interface InvitationsListProps {
  workspaceId: string
}

const ROLE_VARIANTS: Record<MemberRole, 'default' | 'destructive' | 'outline' | 'secondary'> = {
  ADMIN: 'destructive',
  EDITOR: 'default',
  VIEWER: 'secondary',
}

export function InvitationsList({ workspaceId }: InvitationsListProps) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)

  const { data: invitations, isLoading } = useWorkspaceInvitations(workspaceId)
  const createInvitation = useCreateInvitation()
  const deleteInvitation = useDeleteInvitation()

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!email.trim()) return
    try {
      await createInvitation.mutateAsync({
        workspaceId,
        data: { email: email.trim() },
      })
      setEmail('')
    } catch {
      setError('Failed to send invitation.')
    }
  }

  const handleDelete = async (invitationId: string) => {
    if (!window.confirm('Revoke this invitation?')) return
    try {
      await deleteInvitation.mutateAsync({ workspaceId, invitationId })
    } catch {
      setError('Failed to revoke invitation.')
    }
  }

  if (isLoading) {
    return <div className="text-muted-foreground">Loading invitations...</div>
  }

  return (
    <section className="rounded-lg border border-border bg-card p-6 space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Invitations</h2>
        <p className="text-sm text-muted-foreground">
          Pending workspace invitations. Invitees have 7 days to accept.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-destructive/10 border border-destructive/50 text-sm text-destructive">
          {error}
        </div>
      )}

      <form onSubmit={handleCreate} className="flex items-end gap-3">
        <div className="flex-1 space-y-2">
          <Label htmlFor="invitation-email">Email</Label>
          <Input
            id="invitation-email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. alice@example.com"
          />
        </div>
        <Button type="submit" disabled={!email.trim()}>
          <Send className="mr-2 h-4 w-4" />
          Send invitation
        </Button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="text-left p-3 text-muted-foreground text-xs font-medium">Email</th>
              <th className="text-left p-3 text-muted-foreground text-xs font-medium">Role</th>
              <th className="text-left p-3 text-muted-foreground text-xs font-medium">Expires</th>
              <th className="text-right p-3 text-muted-foreground text-xs font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(invitations || []).length === 0 ? (
              <tr>
                <td colSpan={4} className="p-8 text-center text-muted-foreground">
                  No pending invitations.
                </td>
              </tr>
            ) : (
              (invitations || []).map((invitation: Invitation) => {
                const expiresAt = new Date(invitation.expiresAt)
                const isExpired = expiresAt < new Date()
                return (
                  <tr key={invitation.id} className="border-b">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{invitation.email}</div>
                          <div className="text-xs text-muted-foreground">
                            {invitation.workspace.name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <Badge variant={ROLE_VARIANTS[invitation.role]}>
                        {invitation.role}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <span className={cn('text-xs font-mono', isExpired && 'text-destructive')}>
                        {isExpired ? 'Expired' : expiresAt.toLocaleString()}
                      </span>
                    </td>
                    <td className="p-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(invitation.id)}
                        className="h-8 w-8 p-0 text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
