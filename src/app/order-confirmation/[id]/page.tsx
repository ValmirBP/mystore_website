import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { formatPrice } from '@/lib/format'

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) notFound()

  const { data: order } = await supabase
    .from('orders')
    .select('id, shipping_name, shipping_address, subtotal_cents, tax_cents, total_cents, created_at')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!order) notFound()

  return (
    <main className="mx-auto max-w-lg px-6 py-16 text-center">
      <h1 className="mb-4 font-display text-4xl uppercase">Order placed</h1>
      <p className="text-ink-soft">Thanks, {order.shipping_name}. We're sending this to:</p>
      <p className="mt-2">{order.shipping_address}</p>
      <p className="mt-8 font-mono text-sm">Order #{order.id.slice(0, 8)}</p>
      <p className="font-mono text-lg">{formatPrice(order.total_cents)}</p>
    </main>
  )
}
