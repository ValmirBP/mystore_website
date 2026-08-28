import { SignupForm } from '@/components/signup-form'
import { getRedirectTarget } from '@/lib/auth/redirect'

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>
}) {
  const params = await searchParams
  const redirectTo = getRedirectTarget(params.redirect)

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="mb-8 font-display text-4xl uppercase">Create account</h1>
      <SignupForm redirectTo={redirectTo} />
    </main>
  )
}
