import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { RequestBuilder } from '@/components/request-builder/RequestBuilder'

export default async function RequestPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; id: string }>
}) {
  const { id } = await params
  const session = await auth()
  if (!session?.user) {
    return redirect('/auth/signin')
  }

  const request = await prisma.request.findFirst({
    where: {
      id,
      collection: {
        workspace: {
          members: {
            some: { userId: session.user.id },
          },
        },
      },
    },
  })

  if (!request) {
    return redirect('/settings')
  }

  return <RequestBuilder requestId={id} />
}
