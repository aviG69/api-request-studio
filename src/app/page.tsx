'use client'

import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { signOut } from 'next-auth/react'

export default function Home() {
  const { data: session, status } = useSession()

  // Show signed-in state when authenticated
  if (status === 'authenticated') {
    return (
      <div className="flex flex-col h-screen bg-background text-foreground">
        {/* Navbar */}
        <nav className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
                  <span className="text-primary-foreground text-sm font-bold">A</span>
                </div>
                <span className="text-xl font-bold tracking-tight">API Request Studio</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-muted-foreground">
                  {session?.user?.email}
                </span>
                <button
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </nav>

        <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl text-center">
            <h2 className="text-3xl font-bold tracking-tight mb-6">
              Welcome back, {session?.user?.name || session?.user?.email}
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              You&#39;re signed in to API Request Studio.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/settings"
                className="w-full sm:w-auto rounded-md bg-primary px-6 py-3 text-lg font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Loading state
  if (status === 'loading') {
    return (
      <div className="flex flex-col h-screen bg-background text-foreground items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      {/* Navbar */}
      <nav className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
                <span className="text-primary-foreground text-sm font-bold">A</span>
              </div>
              <span className="text-xl font-bold tracking-tight">API Request Studio</span>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/auth/signin"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/auth/signup"
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
              >
                Get started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl text-center">
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight mb-6">
            Build, test, and{' '}
            <br />
            <span className="text-primary">collaborate on APIs</span>
          </h1>
          <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
            A modern, open-source API client for developers. Design, debug, and share
            REST, GraphQL, and gRPC requests with your team in real time.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/auth/signup"
              className="w-full sm:w-auto rounded-md bg-primary px-6 py-3 text-lg font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
            >
              Start building &rsquo;s free
            </Link>
            <Link
              href="#features"
              className="w-full sm:w-auto rounded-md border border-input bg-background px-6 py-3 text-lg font-medium text-foreground shadow-sm hover:bg-accent transition-colors"
            >
              View features
            </Link>
          </div>
        </div>
      </div>

      {/* Features */}
      <section id="features" className="py-24 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-3xl font-bold mb-4">Everything you need for API development</h2>
            <p className="text-muted-foreground">Request Studio replaces Postman, Insomnia, and more</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon="Request"
              title="Request Builder"
              description="Full-featured HTTP client with support for REST, GraphQL, and more. Variable interpolation, auth helpers, and code generation included."
            />
            <FeatureCard
              icon="Layer2"
              title="Collections & Workspaces"
              description="Organize requests into collections and share them with your team through workspaces with role-based access control."
            />
            <FeatureCard
              icon="Monitor"
              title="History & Environments"
              description="Auto-save every request execution with full timing breakdown. Manage environments with secret variables and quick switching."
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <div className="border-t border-border py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">Ready to get started?</h2>
          <p className="text-muted-foreground mb-8">Join thousands of developers shipping better APIs.</p>
          <Link
            href="/auth/signup"
            className="rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
          >
            Create your first workspace
          </Link>
        </div>
      </div>
    </div>
  )
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: string
  title: string
  description: string
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center mb-4">
        <span className="text-muted-foreground">{icon}</span>
      </div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}