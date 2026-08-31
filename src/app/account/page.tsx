import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { signOut } from '@/lib/auth/actions'

export default async function AccountPage() {
  let user = null
  try {
    const supabase = await createClient()
    const {
      data: { user: fetchedUser },
    } = await supabase.auth.getUser()
    user = fetchedUser
  } catch {
    // Supabase isn't configured/reachable — fail closed: treat as signed out.
  }
  if (!user) redirect('/login?redirect=/account')

  return (
    <main className="mx-auto max-w-lg px-6 py-16">
      <h1 className="mb-8 font-display text-4xl uppercase">Account</h1>
      <p className="mb-8 text-ink-soft">Signed in as {user.email}</p>
      <form action={signOut}>
        <button
          type="submit"
          className="bg-ink px-6 py-3 text-sm uppercase tracking-wide text-ground"
        >
          Sign out
        </button>
      </form>
    </main>
  )
}
