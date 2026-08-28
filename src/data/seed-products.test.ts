import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { seedCategories, seedProducts } from './seed-products'

const BANNED_PHRASES = [
  'unique, authentic',
  'we sell not only',
  'quality products',
  'nice and easy',
  'happy hour and more',
]

describe('seedCategories', () => {
  it('matches the four categories from the spec', () => {
    expect(seedCategories.map((c) => c.slug).sort()).toEqual(
      ['automotive', 'clothing', 'furniture', 'toys'].sort()
    )
  })
})

describe('seedProducts', () => {
  it('has at least two products per category', () => {
    for (const category of seedCategories) {
      const count = seedProducts.filter((p) => p.categorySlug === category.slug).length
      expect(count).toBeGreaterThanOrEqual(2)
    }
  })

  it('has unique, kebab-case slugs', () => {
    const slugs = seedProducts.map((p) => p.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    }
  })

  it('has a positive price and specific, human-written descriptions', () => {
    for (const product of seedProducts) {
      expect(product.priceCents).toBeGreaterThan(0)
      expect(product.description.length).toBeGreaterThanOrEqual(40)
      for (const phrase of BANNED_PHRASES) {
        expect(product.description.toLowerCase()).not.toContain(phrase)
      }
    }
  })

  it('points at an image file that was actually downloaded', () => {
    for (const product of seedProducts) {
      const filePath = path.join(process.cwd(), 'public', product.imageUrl)
      expect(existsSync(filePath), `${product.imageUrl} should exist on disk`).toBe(true)
    }
  })
})
