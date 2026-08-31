import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockGetUser = vi.fn()
const mockFrom = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  }),
}))

const mockRedirect = vi.fn((path: string) => {
  throw new Error(`REDIRECT:${path}`)
})
vi.mock('next/navigation', () => ({
  redirect: (path: string) => mockRedirect(path),
}))

function makeQueryResult(result: { data?: any; error?: any }) {
  const builder: any = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    insert: vi.fn(() => builder),
    delete: vi.fn(() => builder),
    single: vi.fn(() => Promise.resolve(result)),
    then: (resolve: any, reject: any) => Promise.resolve(result).then(resolve, reject),
  }
  return builder
}

function buildFormData(fields: Record<string, string>) {
  const formData = new FormData()
  for (const [key, value] of Object.entries(fields)) formData.set(key, value)
  return formData
}

const { placeOrder } = await import('./actions')

describe('placeOrder', () => {
  beforeEach(() => {
    mockGetUser.mockReset()
    mockFrom.mockReset()
    mockRedirect.mockClear()
  })

  it('redirects to login when not authenticated', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } })

    await expect(
      placeOrder({}, buildFormData({ shippingName: 'Alex', shippingAddress: '1 Main St' }))
    ).rejects.toThrow('REDIRECT:/login?redirect=/checkout')
  })

  it('returns a validation error without touching the cart', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })

    const result = await placeOrder({}, buildFormData({ shippingName: '', shippingAddress: '' }))

    expect(result).toEqual({ error: 'Enter a shipping name.' })
    expect(mockFrom).not.toHaveBeenCalled()
  })

  it('returns an error when the cart is empty', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    mockFrom.mockReturnValueOnce(makeQueryResult({ data: [], error: null }))

    const result = await placeOrder(
      {},
      buildFormData({ shippingName: 'Alex', shippingAddress: '1 Main St' })
    )

    expect(result).toEqual({ error: 'Your cart is empty.' })
  })

  it('throws when the cart read itself fails', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    mockFrom.mockReturnValueOnce(
      makeQueryResult({ data: null, error: new Error('connection refused') })
    )

    await expect(
      placeOrder({}, buildFormData({ shippingName: 'Alex', shippingAddress: '1 Main St' }))
    ).rejects.toThrow('connection refused')
  })

  it('creates an order and order items, clears the cart, and redirects on success', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    const cartRows = [
      { quantity: 2, products: { id: 'prod-1', price_cents: 4200 } },
      { quantity: 1, products: { id: 'prod-2', price_cents: 3200 } },
    ]
    const cartSelectBuilder = makeQueryResult({ data: cartRows, error: null })
    const orderInsertBuilder = makeQueryResult({ data: { id: 'order-123' }, error: null })
    const itemsInsertBuilder = makeQueryResult({ data: null, error: null })
    const cartDeleteBuilder = makeQueryResult({ data: null, error: null })

    mockFrom
      .mockReturnValueOnce(cartSelectBuilder)
      .mockReturnValueOnce(orderInsertBuilder)
      .mockReturnValueOnce(itemsInsertBuilder)
      .mockReturnValueOnce(cartDeleteBuilder)

    await expect(
      placeOrder(
        {},
        buildFormData({ shippingName: 'Alex Rivera', shippingAddress: '1 Main St' })
      )
    ).rejects.toThrow('REDIRECT:/order-confirmation/order-123')

    expect(mockFrom).toHaveBeenNthCalledWith(1, 'cart_items')
    expect(mockFrom).toHaveBeenNthCalledWith(2, 'orders')
    expect(mockFrom).toHaveBeenNthCalledWith(3, 'order_items')
    expect(mockFrom).toHaveBeenNthCalledWith(4, 'cart_items')

    expect(orderInsertBuilder.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'user-1',
        shipping_name: 'Alex Rivera',
        shipping_address: '1 Main St',
        subtotal_cents: 11600,
        tax_cents: 1508,
        total_cents: 13108,
      })
    )

    expect(itemsInsertBuilder.insert).toHaveBeenCalledWith([
      { order_id: 'order-123', product_id: 'prod-1', quantity: 2, unit_price_cents: 4200 },
      { order_id: 'order-123', product_id: 'prod-2', quantity: 1, unit_price_cents: 3200 },
    ])
  })

  it('still redirects to the confirmation page when clearing the cart fails', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    const cartRows = [{ quantity: 1, products: { id: 'prod-1', price_cents: 1000 } }]

    mockFrom
      .mockReturnValueOnce(makeQueryResult({ data: cartRows, error: null }))
      .mockReturnValueOnce(makeQueryResult({ data: { id: 'order-456' }, error: null }))
      .mockReturnValueOnce(makeQueryResult({ data: null, error: null }))
      .mockReturnValueOnce(makeQueryResult({ data: null, error: new Error('delete failed') }))

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(
      placeOrder({}, buildFormData({ shippingName: 'Alex', shippingAddress: '1 Main St' }))
    ).rejects.toThrow('REDIRECT:/order-confirmation/order-456')

    expect(consoleErrorSpy).toHaveBeenCalled()
    consoleErrorSpy.mockRestore()
  })
})
