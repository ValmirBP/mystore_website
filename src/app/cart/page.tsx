import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { getCart, updateCartItemQuantity, removeCartItem } from '@/lib/cart/actions'
import { calculateCartTotals } from '@/lib/cart/totals'
import { formatPrice } from '@/lib/format'

export default async function CartPage() {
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

  if (!user) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="mb-4 font-display text-4xl uppercase">Your cart</h1>
        <p className="text-ink-soft">
          Items you add while browsing are saved on this device.{' '}
          <Link href="/login?redirect=/cart" className="underline">
            Log in
          </Link>{' '}
          to sync them to your account and check out.
        </p>
      </main>
    )
  }

  const cart = await getCart()
  const totals = calculateCartTotals(
    cart.map((row) => ({ priceCents: row.product.priceCents, quantity: row.quantity }))
  )

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="mb-10 font-display text-4xl uppercase">Your cart</h1>
      {cart.length === 0 ? (
        <p className="text-ink-soft">
          Nothing here yet.{' '}
          <Link href="/" className="underline">
            Browse the catalog
          </Link>
          .
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          <ul className="flex flex-col gap-6">
            {cart.map((row) => (
              <li key={row.id} className="flex items-center gap-4 border-b border-line pb-6">
                <div className="relative h-24 w-20 flex-shrink-0">
                  <Image src={row.product.imageUrl} alt={row.product.name} fill className="object-cover" />
                </div>
                <div className="flex-1">
                  <p>{row.product.name}</p>
                  <form action={updateCartItemQuantity.bind(null, row.id)} className="mt-2 flex items-center gap-2 text-sm">
                    <label>
                      Qty
                      <input
                        type="number"
                        name="quantity"
                        min={0}
                        defaultValue={row.quantity}
                        className="ml-2 w-16 border border-line bg-card px-2 py-1"
                      />
                    </label>
                    <button type="submit" className="underline">
                      Update
                    </button>
                  </form>
                  <form action={removeCartItem.bind(null, row.id)}>
                    <button type="submit" className="mt-1 text-sm underline">
                      Remove
                    </button>
                  </form>
                </div>
                <p className="font-mono text-sm">{formatPrice(row.product.priceCents * row.quantity)}</p>
              </li>
            ))}
          </ul>
          <div className="flex flex-col items-end gap-1 font-mono text-sm">
            <p>Subtotal: {formatPrice(totals.subtotalCents)}</p>
            <p>Estimated tax (13%): {formatPrice(totals.taxCents)}</p>
            <p className="text-base">Total: {formatPrice(totals.totalCents)}</p>
          </div>
          <Link
            href="/checkout"
            className="ml-auto bg-ink px-7 py-3 text-sm uppercase tracking-wide text-ground"
          >
            Checkout →
          </Link>
        </div>
      )}
    </main>
  )
}
