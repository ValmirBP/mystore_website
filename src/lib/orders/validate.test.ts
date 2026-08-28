import { describe, it, expect } from 'vitest'
import { validateShippingForm } from './validate'

describe('validateShippingForm', () => {
  it('accepts a name and address', () => {
    expect(
      validateShippingForm({ shippingName: 'Alex Rivera', shippingAddress: '12 Main St' })
    ).toBeNull()
  })

  it('rejects a missing name', () => {
    expect(
      validateShippingForm({ shippingName: '  ', shippingAddress: '12 Main St' })
    ).toBe('Enter a shipping name.')
  })

  it('rejects a missing address', () => {
    expect(
      validateShippingForm({ shippingName: 'Alex Rivera', shippingAddress: '' })
    ).toBe('Enter a shipping address.')
  })
})
