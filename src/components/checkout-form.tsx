'use client'

import { useActionState } from 'react'
import { placeOrder, type PlaceOrderState } from '@/lib/orders/actions'

const initialState: PlaceOrderState = {}

export function CheckoutForm() {
  const [state, formAction, pending] = useActionState(placeOrder, initialState)

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Full name
        <input name="shippingName" required className="border border-line bg-card px-3 py-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Shipping address
        <textarea
          name="shippingAddress"
          required
          rows={3}
          className="border border-line bg-card px-3 py-2"
        />
      </label>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="bg-ink px-6 py-3 text-sm uppercase tracking-wide text-ground disabled:opacity-60"
      >
        {pending ? 'Placing order…' : 'Place order'}
      </button>
    </form>
  )
}
