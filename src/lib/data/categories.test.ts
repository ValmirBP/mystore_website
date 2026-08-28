import { describe, it, expect } from 'vitest'
import { isValidCategorySlug } from './categories'

describe('isValidCategorySlug', () => {
  it('accepts the four known categories', () => {
    for (const slug of ['clothing', 'furniture', 'toys', 'automotive']) {
      expect(isValidCategorySlug(slug)).toBe(true)
    }
  })

  it('rejects anything else', () => {
    expect(isValidCategorySlug('electronics')).toBe(false)
    expect(isValidCategorySlug('')).toBe(false)
  })
})
