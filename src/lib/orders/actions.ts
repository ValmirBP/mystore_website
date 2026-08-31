'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { calculateCartTotals } from '@/lib/cart/totals'
import { validateShippingForm } from '@/lib/orders/validate'

export type PlaceOrderState = { error?: string }

export async function placeOrder(
  _prevState: PlaceOrderState,
  formData: FormData
): Promise<PlaceOrderState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirect=/checkout')

  const shippingName = String(formData.get('shippingName') ?? '')
  const shippingAddress = String(formData.get('shippingAddress') ?? '')
  const validationError = validateShippingForm({ shippingName, shippingAddress })
  if (validationError) return { error: validationError }

  const { data: cartRows, error: cartError } = await supabase
    .from('cart_items')
    .select('quantity, products(id, price_cents)')
    .eq('user_id', user.id)
  if (cartError) throw cartError
  if (!cartRows || cartRows.length === 0) return { error: 'Your cart is empty.' }

  const lines = cartRows.map((row: any) => ({
    productId: row.products.id as string,
    priceCents: row.products.price_cents as number,
    quantity: row.quantity as number,
  }))
  const totals = calculateCartTotals(lines)

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      user_id: user.id,
      shipping_name: shippingName,
      shipping_address: shippingAddress,
      subtotal_cents: totals.subtotalCents,
      tax_cents: totals.taxCents,
      total_cents: totals.totalCents,
    })
    .select('id')
    .single()
  if (orderError) throw orderError

  const orderItems = lines.map((line) => ({
    order_id: order.id,
    product_id: line.productId,
    quantity: line.quantity,
    unit_price_cents: line.priceCents,
  }))
  const { error: itemsError } = await supabase.from('order_items').insert(orderItems)
  if (itemsError) throw itemsError

  const { error: clearCartError } = await supabase.from('cart_items').delete().eq('user_id', user.id)
  if (clearCartError) {
    console.error('Failed to clear cart after order placement:', clearCartError)
  }

  redirect(`/order-confirmation/${order.id}`)
}
