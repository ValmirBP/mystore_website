import type { Metadata } from 'next'
import { Oswald, Lora, IBM_Plex_Mono } from 'next/font/google'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="flex min-h-screen flex-col font-body">
        <SiteHeader isAuthenticated={false} cartCount={0} />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  )
}
