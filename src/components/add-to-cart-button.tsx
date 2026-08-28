'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { addToCart } from '@/lib/cart/actions'
import { addLocalItem, readLocalCart, writeLocalCart } from '@/lib/cart/local-cart'
import type { Product } from '@/lib/data/products'

export function AddToCartButton({
  product,
  isAuthenticated,
}: {
  product: Product
  isAuthenticated: boolean
}) {
  const router = useRouter()
  const [quantity, setQuantity] = useState(1)
  const [status, setStatus] = useState<'idle' | 'added' | 'error'>('idle')

  async function handleAdd() {
    if (isAuthenticated) {
      try {
        await addToCart(product.id, quantity)
        router.refresh()
        setStatus('added')
      } catch {
        // The account-backed cart write failed (expired session, transient
        // Supabase error, etc.) — surface it instead of leaving the button
        // silently unresponsive.
        setStatus('error')
      }
    } else {
      try {
        writeLocalCart(addLocalItem(readLocalCart(), product.id, quantity))
        setStatus('added')
      } catch {
        // localStorage unavailable (private browsing, storage disabled, quota exceeded).
        setStatus('error')
      }
    }
  }

  return (
    <div className="flex items-center gap-4">
      <label className="flex items-center gap-2 text-sm">
        Qty
        <input
          type="number"
          min={1}
          max={product.stock}
          value={quantity}
          onChange={(event) => setQuantity(Number(event.target.value))}
          className="w-16 border border-line bg-card px-2 py-1"
        />
      </label>
      <button
        type="button"
        onClick={handleAdd}
        disabled={product.stock === 0}
        className="bg-ink px-6 py-3 text-sm uppercase tracking-wide text-ground disabled:opacity-50"
      >
        {status === 'added' ? 'Added ✓' : 'Add to cart'}
      </button>
      {status === 'error' ? (
        <span className="text-sm text-ink-soft">Couldn&apos;t add to cart — try again.</span>
      ) : null}
    </div>
  )
}
