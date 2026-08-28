export const TAX_RATE = 0.13

export type CartLine = { priceCents: number; quantity: number }

export type CartTotals = {
  subtotalCents: number
  taxCents: number
  totalCents: number
}

export function calculateCartTotals(items: CartLine[]): CartTotals {
  const subtotalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0)
  const taxCents = Math.round(subtotalCents * TAX_RATE)
  return { subtotalCents, taxCents, totalCents: subtotalCents + taxCents }
}
