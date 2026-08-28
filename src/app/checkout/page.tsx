import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CheckoutForm } from '@/components/checkout-form'

export default async function CheckoutPage() {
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
  if (!user) redirect('/login?redirect=/checkout')

  return (
    <main className="mx-auto max-w-lg px-6 py-16">
      <h1 className="mb-8 font-display text-4xl uppercase">Checkout</h1>
      <CheckoutForm />
    </main>
  )
}
