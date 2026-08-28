import { describe, it, expect, vi } from 'vitest'

const mockOrder = vi.fn()
const mockEq = vi.fn(() => ({ order: mockOrder }))
const mockSelect = vi.fn(() => ({ eq: mockEq }))
const mockFrom = vi.fn(() => ({ select: mockSelect }))

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ from: mockFrom }),
}))

const { getProductsByCategory } = await import('./products')

describe('getProductsByCategory', () => {
  it('filters by category slug and maps snake_case rows to camelCase', async () => {
    mockOrder.mockResolvedValueOnce({
      data: [
        {
          id: '1',
          slug: 'heirloom-wooden-train-set',
          name: 'Heirloom Wooden Train Set',
          description: 'Beechwood track and cars sized for small hands.',
          price_cents: 4200,
          image_url: '/images/products/heirloom-wooden-train-set.jpg',
          rating: 4.9,
          rating_count: 301,
          stock: 60,
          categories: { slug: 'toys' },
        },
      ],
      error: null,
    })

    const result = await getProductsByCategory('toys')

    expect(mockFrom).toHaveBeenCalledWith('products')
    expect(mockEq).toHaveBeenCalledWith('categories.slug', 'toys')
    expect(result).toEqual([
      {
        id: '1',
        slug: 'heirloom-wooden-train-set',
        name: 'Heirloom Wooden Train Set',
        description: 'Beechwood track and cars sized for small hands.',
        priceCents: 4200,
        imageUrl: '/images/products/heirloom-wooden-train-set.jpg',
        rating: 4.9,
        ratingCount: 301,
        stock: 60,
        categorySlug: 'toys',
      },
    ])
  })
})
