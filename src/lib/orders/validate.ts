export function validateShippingForm(input: {
  shippingName: string
  shippingAddress: string
}): string | null {
  if (!input.shippingName.trim()) return 'Enter a shipping name.'
  if (!input.shippingAddress.trim()) return 'Enter a shipping address.'
  return null
}
