import { describe, it, expect } from 'vitest'
import { addLocalItem, updateLocalItemQuantity, removeLocalItem } from './local-cart'

describe('addLocalItem', () => {
  it('adds a new product', () => {
    expect(addLocalItem([], 'p1', 2)).toEqual([{ productId: 'p1', quantity: 2 }])
  })

  it('increments quantity when the product is already in the cart', () => {
    const items = [{ productId: 'p1', quantity: 1 }]
    expect(addLocalItem(items, 'p1', 2)).toEqual([{ productId: 'p1', quantity: 3 }])
  })
})

describe('updateLocalItemQuantity', () => {
  it('sets the quantity for an existing item', () => {
    const items = [{ productId: 'p1', quantity: 1 }]
    expect(updateLocalItemQuantity(items, 'p1', 5)).toEqual([{ productId: 'p1', quantity: 5 }])
  })

  it('removes the item when quantity drops to zero or below', () => {
    const items = [{ productId: 'p1', quantity: 1 }]
    expect(updateLocalItemQuantity(items, 'p1', 0)).toEqual([])
  })
})

describe('removeLocalItem', () => {
  it('removes only the matching product', () => {
    const items = [
      { productId: 'p1', quantity: 1 },
      { productId: 'p2', quantity: 3 },
    ]
    expect(removeLocalItem(items, 'p1')).toEqual([{ productId: 'p2', quantity: 3 }])
  })
})
