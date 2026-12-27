import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { CreateRequestForm } from '@/components/dashboard/CreateRequestForm'
import { CollectionHeaderActions } from '@/components/dashboard/CollectionHeaderActions'
import { RequestRow } from '@/components/dashboard/RequestRow'
import type { Collection } from '@/types/collection'

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; id: string }>
}) {
  const { workspaceSlug, id } = await params
  const session = await auth()
  if (!session?.user) {
    return redirect('/auth/signin')
  }

  const collection = (await prisma.collection.findFirst({
    where: {
      id,
      workspace: {
        slug: workspaceSlug,
        members: {
          some: { userId: session.user.id },
        },
      },
    },
    include: {
      requests: {
        orderBy: { order: 'asc' },
      },
    },
  })) as unknown as Collection

  if (!collection) {
    return redirect(`/w/${workspaceSlug}`)
  }

  return (
    <div className="space-y-6">
      <CollectionHeaderActions collection={collection} />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-muted-foreground text-sm">
            {(collection.requests?.length ?? 0)} requests
          </p>
        </div>
        <CreateRequestForm workspaceSlug={workspaceSlug} collectionId={collection.id} />
      </div>

      {(collection.requests?.length ?? 0) === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          No requests yet. Create your first request to get started.
        </div>
      ) : (
        <div className="space-y-2">
          {(collection.requests ?? []).map((request) => (
            <RequestRow
              key={request.id}
              request={request}
              workspaceSlug={workspaceSlug}
              collectionId={collection.id}
              onRequestChange={() => {}}
            />
          ))}
        </div>
      )}
    </div>
  )
}
