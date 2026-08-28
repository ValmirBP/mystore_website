import { describe, it, expect } from 'vitest'
import { formatPrice } from './format'

describe('formatPrice', () => {
  it('formats whole dollars', () => {
    expect(formatPrice(14800)).toBe('$148.00')
  })

  it('formats cents that need padding', () => {
    expect(formatPrice(3900)).toBe('$39.00')
  })

  it('formats zero', () => {
    expect(formatPrice(0)).toBe('$0.00')
  })
})
