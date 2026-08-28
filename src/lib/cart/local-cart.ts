export type LocalCartItem = { productId: string; quantity: number }

const STORAGE_KEY = 'wren-oak:guest-cart'
export const CART_UPDATED_EVENT = 'wren-oak:cart-updated'

export function addLocalItem(
  items: LocalCartItem[],
  productId: string,
  quantity: number
): LocalCartItem[] {
  const existing = items.find((item) => item.productId === productId)
  if (existing) {
    return items.map((item) =>
      item.productId === productId ? { ...item, quantity: item.quantity + quantity } : item
    )
  }
  return [...items, { productId, quantity }]
}

export function updateLocalItemQuantity(
  items: LocalCartItem[],
  productId: string,
  quantity: number
): LocalCartItem[] {
  if (quantity <= 0) return removeLocalItem(items, productId)
  return items.map((item) => (item.productId === productId ? { ...item, quantity } : item))
}

export function removeLocalItem(items: LocalCartItem[], productId: string): LocalCartItem[] {
  return items.filter((item) => item.productId !== productId)
}

export function readLocalCart(): LocalCartItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as LocalCartItem[]) : []
  } catch {
    return []
  }
}

export function writeLocalCart(items: LocalCartItem[]): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT))
}

export function clearLocalCart(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT))
}
