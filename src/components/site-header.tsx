'use client'

import Link from 'next/link'
import { useState } from 'react'

const NAV_LINKS = [
  { href: '/clothing', label: 'Clothing' },
  { href: '/furniture', label: 'Furniture' },
  { href: '/toys', label: 'Toys' },
  { href: '/automotive', label: 'Automotive' },
  { href: '/about', label: 'About' },
]

export function SiteHeader({
  isAuthenticated,
  cartCount,
}: {
  isAuthenticated: boolean
  cartCount: number
}) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-6">
        <Link href="/" className="font-display text-2xl uppercase tracking-tight">
          Wren &amp; Oak
        </Link>
        <nav className="hidden gap-8 text-sm uppercase tracking-wide md:flex" aria-label="Departments" aria-hidden="true">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="hover:opacity-60">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-5 font-mono text-xs uppercase tracking-wide md:flex">
          <Link href={isAuthenticated ? '/account' : '/login'}>
            {isAuthenticated ? 'Account' : 'Log in'}
          </Link>
          <Link href="/cart">Cart · {cartCount}</Link>
        </div>
        <button
          type="button"
          className="font-mono text-xs uppercase tracking-wide md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          Menu
        </button>
      </div>
      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Departments"
          className="flex flex-col gap-4 border-t border-line px-6 py-4 md:hidden"
        >
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
              {link.label}
            </Link>
          ))}
          <Link href={isAuthenticated ? '/account' : '/login'} onClick={() => setMenuOpen(false)}>
            {isAuthenticated ? 'Account' : 'Log in'}
          </Link>
          <Link href="/cart" onClick={() => setMenuOpen(false)}>
            Cart · {cartCount}
          </Link>
        </nav>
      )}
    </header>
  )
}
