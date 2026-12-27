import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { CreateEnvironmentForm } from '@/components/dashboard/CreateEnvironmentForm'
import { EnvironmentList } from '@/components/dashboard/EnvironmentList'

export default async function EnvironmentsPage({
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
    include: {
      environments: {
        include: { variables: true },
        orderBy: [{ isActive: 'desc' }, { updatedAt: 'desc' }],
      },
    },
  })

  if (!workspace) {
    return redirect('/settings')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Environments</h1>
          <p className="text-muted-foreground text-sm">
            Manage environment variables per workspace. Variables resolve {'{{var}}'} across scopes.
          </p>
        </div>
        <CreateEnvironmentForm workspaceId={workspace.id} />
      </div>

      <EnvironmentList workspaceId={workspace.id} environments={workspace.environments} />
    </div>
  )
}
