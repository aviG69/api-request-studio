'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AuthErrorContent } from './AuthErrorContent'

export const dynamic = 'force-dynamic'

export default function AuthErrorPage() {
  const searchParams = useSearchParams()
  const [error, setError] = useState<string>('Default')

  useEffect(() => {
    setError(searchParams.get('error') || 'Default')
  }, [searchParams])

  return <AuthErrorContent error={error} />
}