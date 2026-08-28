import type { Metadata } from 'next'
import { Oswald, Lora, IBM_Plex_Mono } from 'next/font/google'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { CartSync } from '@/components/cart-sync'
import { createClient } from '@/lib/supabase/server'
import './globals.css'

const display = Oswald({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
})
const body = Lora({ subsets: ['latin'], variable: '--font-body' })
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono' })

export const metadata: Metadata = {
  title: 'Wren & Oak',
  description: 'Considered goods for a whole life — clothing, furniture, toys, and automotive.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let user = null
  let cartCount = 0

  try {
    const supabase = await createClient()
    const {
      data: { user: fetchedUser },
    } = await supabase.auth.getUser()
    user = fetchedUser

    if (user) {
      const { count } = await supabase
        .from('cart_items')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
      cartCount = count ?? 0
    }
  } catch {
    // Supabase isn't configured yet (missing env vars) or unreachable — render signed-out.
  }

  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="flex min-h-screen flex-col font-body">
        <CartSync />
        <SiteHeader isAuthenticated={Boolean(user)} cartCount={cartCount} />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  )
}
