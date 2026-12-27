import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { WorkspaceSettingsForm } from '@/components/dashboard/WorkspaceSettingsForm'
import { MembersList } from '@/components/dashboard/MembersList'
import { InvitationsList } from '@/components/dashboard/InvitationsList'

export default async function WorkspaceSettingsPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>
}) {
  const { workspaceSlug } = await params
  const session = await auth()
  if (!session?.user) {
    return redirect('/auth/signin')
  }

  const workspace = await prisma.workspace.findFirst({
    where: {
      slug: workspaceSlug,
      members: {
        some: { userId: session.user.id },
      },
    },
    select: { id: true },
  })

  if (!workspace) {
    return redirect('/settings')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Workspace Settings</h1>
        <p className="text-muted-foreground text-sm">
          Manage workspace details, members, and invitations.
        </p>
      </div>

      <WorkspaceSettingsForm workspaceId={workspace.id} />
      <MembersList workspaceId={workspace.id} />
      <InvitationsList workspaceId={workspace.id} />
    </div>
  )
}
