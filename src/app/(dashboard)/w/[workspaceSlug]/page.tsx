import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { CreateCollectionForm } from '@/components/dashboard/CreateCollectionForm'

export default async function WorkspaceHomePage({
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
      collections: {
        include: {
          _count: { select: { requests: true } },
        },
        orderBy: { order: 'asc' },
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
          <h1 className="text-2xl font-bold">{workspace.name}</h1>
          <p className="text-muted-foreground text-sm">
            {workspace.collections.length} collection{workspace.collections.length !== 1 ? 's' : ''}
          </p>
        </div>
        <CreateCollectionForm workspaceId={workspace.id} />
      </div>

      {workspace.collections.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          No collections yet. Create your first collection to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {workspace.collections.map((collection) => (
            <a
              key={collection.id}
              href={`/w/${workspaceSlug}/collection/${collection.id}`}
              className="rounded-lg border border-border bg-card p-4 hover:border-primary/50 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium">{collection.name}</h3>
                <span className="text-xs font-mono text-muted-foreground">
                  {collection._count.requests} requests
                </span>
              </div>
              {collection.description && (
                <p className="text-sm text-muted-foreground line-clamp-2">{collection.description}</p>
              )}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
