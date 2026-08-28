import { describe, it, expect } from 'vitest'
import { calculateCartTotals } from './totals'

describe('calculateCartTotals', () => {
  it('returns zeros for an empty cart', () => {
    expect(calculateCartTotals([])).toEqual({ subtotalCents: 0, taxCents: 0, totalCents: 0 })
  })

  it('sums price times quantity across lines', () => {
    const totals = calculateCartTotals([
      { priceCents: 4200, quantity: 2 },
      { priceCents: 3200, quantity: 1 },
    ])
    expect(totals.subtotalCents).toBe(11600)
  })

  it('applies 13% tax, rounded to the nearest cent', () => {
    const totals = calculateCartTotals([{ priceCents: 100, quantity: 1 }])
    expect(totals.taxCents).toBe(13)
    expect(totals.totalCents).toBe(113)
  })
})
