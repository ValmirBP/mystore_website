import { describe, it, expect } from 'vitest'
import { validateLoginForm, validateSignupForm } from './validation'

describe('validateLoginForm', () => {
  it('accepts a valid email and non-empty password', () => {
    expect(validateLoginForm({ email: 'a@b.com', password: 'secret123' })).toEqual({})
  })

  it('flags a missing or malformed email', () => {
    expect(validateLoginForm({ email: '', password: 'secret123' }).email).toBeTruthy()
    expect(validateLoginForm({ email: 'not-an-email', password: 'secret123' }).email).toBeTruthy()
  })

  it('flags an empty password', () => {
    expect(validateLoginForm({ email: 'a@b.com', password: '' }).password).toBeTruthy()
  })
})

describe('validateSignupForm', () => {
  it('accepts a valid name, email, and 8+ character password', () => {
    expect(validateSignupForm({ name: 'Alex Rivera', email: 'a@b.com', password: 'secret123' })).toEqual({})
  })

  it('flags a missing name', () => {
    expect(validateSignupForm({ name: '', email: 'a@b.com', password: 'secret123' }).name).toBeTruthy()
  })

  it('flags a password shorter than 8 characters', () => {
    expect(validateSignupForm({ name: 'Alex', email: 'a@b.com', password: 'short' }).password).toBeTruthy()
  })
})
