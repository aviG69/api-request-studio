import { SignInContent } from './SignInContent'

interface PageProps {
  searchParams: { callbackUrl?: string }
}

export default function SignInPage({ searchParams }: PageProps) {
  const callbackUrl = searchParams.callbackUrl || '/'
  return <SignInContent callbackUrl={callbackUrl} />
}
