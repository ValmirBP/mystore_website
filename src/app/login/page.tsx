import { LoginForm } from '@/components/login-form'
import { getRedirectTarget } from '@/lib/auth/redirect'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>
}) {
  const params = await searchParams
  const redirectTo = getRedirectTarget(params.redirect)

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="mb-8 font-display text-4xl uppercase">Log in</h1>
      <LoginForm redirectTo={redirectTo} />
    </main>
  )
}
