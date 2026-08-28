'use client'

import { useState } from 'react'
import { signInWithFacebook, signInWithGoogle } from '@/lib/auth/actions'

const PROVIDERS = {
  facebook: { label: 'Continue with Facebook', action: signInWithFacebook },
  google: { label: 'Continue with Google', action: signInWithGoogle },
} as const

export function OAuthLoginButton({
  provider,
  redirectTo,
}: {
  provider: keyof typeof PROVIDERS
  redirectTo: string
}) {
  const [error, setError] = useState<string | null>(null)
  const { label, action } = PROVIDERS[provider]

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={async () => {
          const result = await action(redirectTo)
          if (result?.errors.form) setError(result.errors.form)
        }}
        className="border border-line px-6 py-3 text-sm uppercase tracking-wide"
      >
        {label}
      </button>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  )
}
