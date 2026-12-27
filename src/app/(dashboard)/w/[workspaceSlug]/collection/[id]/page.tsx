import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { CreateRequestForm } from '@/components/dashboard/CreateRequestForm'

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

  const collection = await prisma.collection.findFirst({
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
  })

  if (!collection) {
    return redirect(`/w/${workspaceSlug}`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{collection.name}</h1>
          {collection.description && (
            <p className="text-muted-foreground text-sm">{collection.description}</p>
          )}
        </div>
        <CreateRequestForm workspaceSlug={workspaceSlug} collectionId={collection.id} />
      </div>

      {collection.requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          No requests yet. Create your first request to get started.
        </div>
      ) : (
        <div className="space-y-2">
          {collection.requests.map((request) => (
            <a
              key={request.id}
              href={`/w/${workspaceSlug}/collection/${collection.id}/request/${request.id}`}
              className="flex items-center justify-between rounded-lg border border-border bg-card p-3 hover:bg-accent transition-colors"
            >
              <div className="flex items-center gap-2">
                <span
                  className={[
                    'text-xs font-mono font-medium px-2 py-0.5 rounded',
                    {
                      GET: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
                      POST: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
                      PUT: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
                      PATCH: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
                      DELETE: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
                      HEAD: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
                      OPTIONS: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
                    }[request.method] || 'bg-muted text-muted-foreground',
                  ].join(' ')}
                >
                  {request.method}
                </span>
                <h3 className="font-medium truncate max-w-md">{request.name}</h3>
              </div>
              {request.url && <p className="text-xs text-muted-foreground truncate">{request.url}</p>}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
