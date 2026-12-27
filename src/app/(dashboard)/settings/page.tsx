import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { CreateWorkspaceForm } from '@/components/dashboard/CreateWorkspaceForm'

export default async function SettingsPage() {
  const session = await auth()
  if (!session?.user) {
    return redirect('/auth/signin')
  }

  const workspaces = await prisma.workspace.findMany({
    where: {
      members: {
        some: { userId: session.user.id },
      },
    },
    orderBy: { updatedAt: 'desc' },
  })

  return (
    <div className="mx-auto p-6 md:max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm">
          Manage your workspaces and account
        </p>
      </div>

      <CreateWorkspaceForm />

      {workspaces.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold mb-4">Your workspaces</h2>
          <div className="space-y-2">
            {workspaces.map((workspace) => (
              <a
                key={workspace.id}
                href={`/w/${workspace.slug}`}
                className="block px-4 py-3 rounded-lg border border-border text-foreground hover:bg-accent transition-colors"
              >
                <div className="font-medium">{workspace.name}</div>
                <p className="text-xs text-muted-foreground">{workspace.slug}</p>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold mb-4">Account</h2>
        <p className="text-sm text-muted-foreground">
          {session.user?.email}
        </p>
      </section>
    </div>
  )
}
