'use client'

import { useActionState } from 'react'
import { signUpWithEmail, type AuthActionState } from '@/lib/auth/actions'
import { OAuthLoginButton } from '@/components/oauth-login-button'

const initialState: AuthActionState = { errors: {} }

export function SignupForm({ redirectTo }: { redirectTo: string }) {
  const [state, formAction, pending] = useActionState(signUpWithEmail, initialState)

  return (
    <div className="flex flex-col gap-6">
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="redirect" value={redirectTo} />
        <label className="flex flex-col gap-1 text-sm">
          Name
          <input name="name" type="text" required className="border border-line bg-card px-3 py-2" />
          {state.errors.name && <span className="text-sm text-red-700">{state.errors.name}</span>}
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Email
          <input
            name="email"
            type="email"
            required
            className="border border-line bg-card px-3 py-2"
          />
          {state.errors.email && <span className="text-sm text-red-700">{state.errors.email}</span>}
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Password
          <input
            name="password"
            type="password"
            required
            className="border border-line bg-card px-3 py-2"
          />
          {state.errors.password && (
            <span className="text-sm text-red-700">{state.errors.password}</span>
          )}
        </label>
        {state.errors.form && <p className="text-sm text-red-700">{state.errors.form}</p>}
        <button
          type="submit"
          disabled={pending}
          className="bg-ink px-6 py-3 text-sm uppercase tracking-wide text-ground disabled:opacity-60"
        >
          {pending ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <div className="flex flex-col gap-2">
        <OAuthLoginButton provider="facebook" redirectTo={redirectTo} />
        <OAuthLoginButton provider="google" redirectTo={redirectTo} />
      </div>
    </div>
  )
}
