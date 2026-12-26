import { SignUpContent } from './SignUpContent'

interface PageProps {
  searchParams: { callbackUrl?: string }
}

export default function SignUpPage({ searchParams }: PageProps) {
  const callbackUrl = searchParams.callbackUrl || '/'
  return <SignUpContent callbackUrl={callbackUrl} />
}
