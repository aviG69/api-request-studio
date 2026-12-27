import { SignInContent } from './SignInContent'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: { callbackUrl?: string }
}

export default async function SignInPage({ searchParams }: PageProps) {
  const params = await searchParams
  const callbackUrl = params.callbackUrl || '/'
  return <SignInContent callbackUrl={callbackUrl} />
}
