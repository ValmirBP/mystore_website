import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getRedirectTarget } from '@/lib/auth/redirect'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const redirectTo = getRedirectTarget(searchParams.get('redirect') ?? undefined)

  if (code) {
    try {
      const supabase = await createClient()
      await supabase.auth.exchangeCodeForSession(code)
    } catch {
      return NextResponse.redirect(`${origin}/login`)
    }
  }

  return NextResponse.redirect(`${origin}${redirectTo}`)
}
