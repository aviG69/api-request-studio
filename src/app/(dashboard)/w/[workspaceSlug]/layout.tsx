import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notFound, redirect } from 'next/navigation'
import { DashboardLayout } from '@/components/dashboard/DashboardLayout'

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ workspaceSlug: string }>
}) {
  const { workspaceSlug } = await params
  const session = await auth()
  if (!session?.user) {
    return redirect(`/auth/signin?callbackUrl=/w/${workspaceSlug}`)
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
    return notFound()
  }

  return <DashboardLayout workspaceSlug={workspace.slug}>{children}</DashboardLayout>
}
