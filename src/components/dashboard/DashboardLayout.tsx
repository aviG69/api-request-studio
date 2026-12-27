'use client'

import { ReactNode, useState } from 'react'
import { Sidebar } from '@/components/sidebar/Sidebar'
import { Header } from '@/components/header/Header'

interface DashboardLayoutProps {
  children: ReactNode
  workspaceSlug?: string
}

export function DashboardLayout({ children, workspaceSlug }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <div className="flex h-screen bg-background">
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        workspaceSlug={workspaceSlug}
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 overflow-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
