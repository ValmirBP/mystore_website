'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

async function requireUserId() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  return { supabase, userId: user.id }
}

export async function addToCart(productId: string, quantity: number): Promise<void> {
  const { supabase, userId } = await requireUserId()
  const { data: existing, error: selectError } = await supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('user_id', userId)
    .eq('product_id', productId)
    .maybeSingle()
  if (selectError) throw selectError

  if (existing) {
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity: existing.quantity + quantity })
      .eq('id', existing.id)
    if (error) throw error
  } else {
    const { error } = await supabase
      .from('cart_items')
      .insert({ user_id: userId, product_id: productId, quantity })
    if (error) throw error
  }
  revalidatePath('/cart')
}

export async function updateCartItemQuantity(itemId: string, formData: FormData): Promise<void> {
  const quantity = Number(formData.get('quantity') ?? 0)
  const { supabase, userId } = await requireUserId()
  if (quantity <= 0) {
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', itemId)
      .eq('user_id', userId)
    if (error) throw error
  } else {
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('id', itemId)
      .eq('user_id', userId)
    if (error) throw error
  }
  revalidatePath('/cart')
}

export async function removeCartItem(itemId: string, _formData: FormData): Promise<void> {
  const { supabase, userId } = await requireUserId()
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', itemId)
    .eq('user_id', userId)
  if (error) throw error
  revalidatePath('/cart')
}

export async function mergeLocalCartIntoAccount(
  items: { productId: string; quantity: number }[]
): Promise<{ productId: string; quantity: number }[]> {
  if (items.length === 0) return []
  const { supabase, userId } = await requireUserId()

  // Merge each item independently so one failure doesn't stop the rest, and
  // report back which items didn't make it in. The caller (CartSync) uses
  // this to clear only the items that actually merged, keeping retries
  // idempotent instead of re-adding quantity that's already in the account.
  const failed: { productId: string; quantity: number }[] = []
  let mergedAny = false

  for (const item of items) {
    try {
      const { data: existing, error: selectError } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('user_id', userId)
        .eq('product_id', item.productId)
        .maybeSingle()
      if (selectError) throw selectError

      if (existing) {
        const { error } = await supabase
          .from('cart_items')
          .update({ quantity: existing.quantity + item.quantity })
          .eq('id', existing.id)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('cart_items')
          .insert({ user_id: userId, product_id: item.productId, quantity: item.quantity })
        if (error) throw error
      }
      mergedAny = true
    } catch {
      failed.push(item)
    }
  }

  if (mergedAny) revalidatePath('/cart')
  return failed
}

export type CartRow = {
  id: string
  quantity: number
  product: { id: string; slug: string; name: string; priceCents: number; imageUrl: string }
}

export async function getCart(): Promise<CartRow[]> {
  const { supabase, userId } = await requireUserId()
  const { data, error } = await supabase
    .from('cart_items')
    .select('id, quantity, products(id, slug, name, price_cents, image_url)')
    .eq('user_id', userId)
  if (error) throw error
  return (data ?? []).map((row: any) => ({
    id: row.id,
    quantity: row.quantity,
    product: {
      id: row.products.id,
      slug: row.products.slug,
      name: row.products.name,
      priceCents: row.products.price_cents,
      imageUrl: row.products.image_url,
    },
  }))
}
