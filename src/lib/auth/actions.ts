'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { validateLoginForm, validateSignupForm, type FormErrors } from '@/lib/auth/validation'
import { getRedirectTarget } from '@/lib/auth/redirect'

export type AuthActionState = { errors: FormErrors }

export async function signInWithEmail(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get('email') ?? '')
  const password = String(formData.get('password') ?? '')
  const redirectTo = getRedirectTarget(String(formData.get('redirect') ?? ''))

  const errors = validateLoginForm({ email, password })
  if (Object.keys(errors).length > 0) return { errors }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { errors: { form: 'Incorrect email or password.' } }

  redirect(redirectTo)
}

export async function signUpWithEmail(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const name = String(formData.get('name') ?? '')
  const email = String(formData.get('email') ?? '')
  const password = String(formData.get('password') ?? '')
  const redirectTo = getRedirectTarget(String(formData.get('redirect') ?? ''))

  const errors = validateSignupForm({ name, email, password })
  if (Object.keys(errors).length > 0) return { errors }

  const supabase = await createClient()
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name } },
  })
  if (error) return { errors: { form: error.message } }

  redirect(redirectTo)
}

async function signInWithOAuthProvider(
  provider: 'facebook' | 'google',
  redirectTo: string
): Promise<AuthActionState | void> {
  const supabase = await createClient()
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${siteUrl}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`,
    },
  })
  if (error || !data.url) {
    return { errors: { form: `${provider === 'facebook' ? 'Facebook' : 'Google'} login is not configured yet.` } }
  }
  redirect(data.url)
}

export async function signInWithFacebook(redirectTo: string): Promise<AuthActionState | void> {
  return signInWithOAuthProvider('facebook', redirectTo)
}

export async function signInWithGoogle(redirectTo: string): Promise<AuthActionState | void> {
  return signInWithOAuthProvider('google', redirectTo)
}

export async function signOut(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}
