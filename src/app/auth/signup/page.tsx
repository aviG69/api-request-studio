import { SignUpContent } from './SignUpContent'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: { callbackUrl?: string }
}

export default async function SignUpPage({ searchParams }: PageProps) {
  const params = await searchParams
  const callbackUrl = params.callbackUrl || '/'
  return <SignUpContent callbackUrl={callbackUrl} />
}
