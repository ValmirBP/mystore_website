import { describe, it, expect } from 'vitest'
import { getRedirectTarget } from './redirect'

describe('getRedirectTarget', () => {
  it('returns a valid relative path', () => {
    expect(getRedirectTarget('/checkout')).toBe('/checkout')
  })

  it('falls back when the value is missing', () => {
    expect(getRedirectTarget(undefined)).toBe('/')
    expect(getRedirectTarget(undefined, '/account')).toBe('/account')
  })

  it('rejects protocol-relative URLs to prevent open redirects', () => {
    expect(getRedirectTarget('//evil.example.com')).toBe('/')
  })

  it('rejects absolute URLs', () => {
    expect(getRedirectTarget('https://evil.example.com')).toBe('/')
  })

  it('takes the first value when given an array', () => {
    expect(getRedirectTarget(['/cart', '/checkout'])).toBe('/cart')
  })
})
