import { AuthErrorContent } from './AuthErrorContent'

interface PageProps {
  searchParams: { error?: string }
}

export default function AuthErrorPage({ searchParams }: PageProps) {
  const error = searchParams.error || 'Default'
  return <AuthErrorContent error={error} />
}
