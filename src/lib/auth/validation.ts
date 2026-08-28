export type FormErrors = Record<string, string>

export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Enter your email address.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.'
  return null
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters.'
  return null
}

export function validateLoginForm(input: { email: string; password: string }): FormErrors {
  const errors: FormErrors = {}
  const emailError = validateEmail(input.email)
  if (emailError) errors.email = emailError
  if (!input.password) errors.password = 'Enter your password.'
  return errors
}

export function validateSignupForm(input: {
  name: string
  email: string
  password: string
}): FormErrors {
  const errors: FormErrors = {}
  if (!input.name.trim()) errors.name = 'Enter your name.'
  const emailError = validateEmail(input.email)
  if (emailError) errors.email = emailError
  const passwordError = validatePassword(input.password)
  if (passwordError) errors.password = passwordError
  return errors
}
