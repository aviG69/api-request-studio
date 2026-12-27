import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { HistoryList } from '@/components/dashboard/HistoryList'

export default async function HistoryPage({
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
  })

  if (!workspace) {
    return redirect('/settings')
  }

  return (
    <div className="space-y-6">
      <HistoryList workspaceId={workspace.id} />
    </div>
  )
}
