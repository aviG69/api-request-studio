'use client'

import { useState } from 'react'
import {
  useWorkspaceMembers,
  useUpdateMemberRole,
  useRemoveMember,
  useInviteMember,
} from '@/hooks/use-workspaces'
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
import { Badge } from '@/components/ui/badge'
import { Trash2, Save, UserPlus } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'

type MemberRole = 'ADMIN' | 'EDITOR' | 'VIEWER'

interface Member {
  id: string
  userId: string
  role: MemberRole
  user: {
    id: string
    name: string | null
    email: string
    avatarUrl: string | null
  }
}

interface MembersListProps {
  workspaceId: string
}

const ROLE_LABELS: Record<MemberRole, string> = {
  ADMIN: 'Admin',
  EDITOR: 'Editor',
  VIEWER: 'Viewer',
}

const ROLE_VARIANTS: Record<MemberRole, 'default' | 'destructive' | 'outline' | 'secondary'> = {
  ADMIN: 'destructive',
  EDITOR: 'default',
  VIEWER: 'secondary',
}

export function MembersList({ workspaceId }: MembersListProps) {
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<MemberRole>('EDITOR')
  const [editingMember, setEditingMember] = useState<string | null>(null)
  const [editingRole, setEditingRole] = useState<MemberRole>('EDITOR')
  const [error, setError] = useState<string | null>(null)

  const { data: members, isLoading } = useWorkspaceMembers(workspaceId)
  const updateMemberRole = useUpdateMemberRole()
  const removeMember = useRemoveMember()
  const inviteMember = useInviteMember()

  const handleUpdateRole = async (memberId: string) => {
    try {
      await updateMemberRole.mutateAsync({
        workspaceId,
        memberId,
        data: { role: editingRole },
      })
      setEditingMember(null)
    } catch {
      setError('Failed to update member role.')
    }
  }

  const handleRemoveMember = async (memberId: string) => {
    if (!window.confirm('Remove this member from the workspace?')) return
    try {
      await removeMember.mutateAsync({ workspaceId, memberId })
    } catch {
      setError('Failed to remove member.')
    }
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!inviteEmail.trim()) return
    try {
      await inviteMember.mutateAsync({
        workspaceId,
        data: { email: inviteEmail.trim(), role: inviteRole },
      })
      setInviteDialogOpen(false)
      setInviteEmail('')
      setInviteRole('EDITOR')
    } catch {
      setError('Failed to invite member.')
    }
  }

  if (isLoading) {
    return <div className="text-muted-foreground">Loading members...</div>
  }

  return (
    <section className="rounded-lg border border-border bg-card p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Members</h2>
          <p className="text-sm text-muted-foreground">
            Manage workspace members and their roles.
          </p>
        </div>
        <Button onClick={() => setInviteDialogOpen(true)} className="flex items-center gap-2">
          <UserPlus className="h-4 w-4" />
          Invite member
        </Button>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-destructive/10 border border-destructive/50 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="text-left p-3 text-muted-foreground text-xs font-medium">Member</th>
              <th className="text-left p-3 text-muted-foreground text-xs font-medium">Role</th>
              <th className="text-right p-3 text-muted-foreground text-xs font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(members || []).length === 0 ? (
              <tr>
                <td colSpan={3} className="p-8 text-center text-muted-foreground">
                  No members yet.
                </td>
              </tr>
            ) : (
              (members || []).map((member: Member) => {
                const isEditing = editingMember === member.id
                return (
                  <tr key={member.id} className="border-b">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                          {(member.user.name?.[0] || member.user.email[0]).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium">{member.user.name || member.user.email}</div>
                          <div className="text-xs text-muted-foreground">{member.user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      {isEditing ? (
                        <Select
                          value={editingRole}
                          onValueChange={setEditingRole as (value: string) => void}
                        >
                          <SelectTrigger className="h-8 w-32">
                            <SelectValue placeholder={editingRole} />
                          </SelectTrigger>
                          <SelectTrigger className="h-8">
                            <SelectValue placeholder={editingRole} />
                          </SelectTrigger>
                          <SelectContent>
                            {(['ADMIN', 'EDITOR', 'VIEWER'] as MemberRole[]).map((role) => (
                              <SelectItem key={role} value={role}>
                                {ROLE_LABELS[role]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge variant={ROLE_VARIANTS[member.role]}>
                          {ROLE_LABELS[member.role]}
                        </Badge>
                      )}
                    </td>
                    <td className="p-3">
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleUpdateRole(member.id)}
                            className="h-8 px-2"
                          >
                            <Save className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingMember(null)}
                            className="h-8 w-8 p-0"
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingMember(member.id)
                              setEditingRole(member.role)
                            }}
                            className="h-8 w-8 p-0"
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveMember(member.id)}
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

      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite member</DialogTitle>
            <DialogDescription>
              Invite someone to join this workspace.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleInvite} className="pt-4 space-y-3">
            <div className="space-y-2">
              <Label htmlFor="invite-email">Email</Label>
              <Input
                id="invite-email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="e.g. alice@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="invite-role">Role</Label>
              <Select value={inviteRole} onValueChange={setInviteRole as (value: string) => void}>
                <SelectTrigger>
                  <SelectValue placeholder={inviteRole} />
                </SelectTrigger>
                <SelectContent>
                  {(['ADMIN', 'EDITOR', 'VIEWER'] as MemberRole[]).map((role) => (
                    <SelectItem key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit">Invite</Button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
