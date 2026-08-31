# Wren & Oak Relaunch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the static HTML/CSS `myStore/` site with a full-stack Next.js + Supabase boutique ("Wren & Oak") that has real email/Facebook/Google auth, a database-backed catalog and cart, a checkout flow (no real payment), automated tests, and a rewritten README.

**Architecture:** Next.js App Router (TypeScript, React Server Components) talks directly to Supabase (Postgres + Auth) from server code using `@supabase/ssr`. Pages that only read data (catalog, product detail) are Server Components; mutations (cart, checkout, auth) go through Server Actions. A thin client-side "guest cart" backed by `localStorage` lets people shop before they have an account; it merges into their real Supabase cart the moment they log in. All product photography is real, licensed stock photography downloaded once and committed to `public/images/`, not fetched live.

**Tech Stack:** Next.js (App Router) + TypeScript, Tailwind CSS, Supabase (`@supabase/supabase-js`, `@supabase/ssr`), Zod-free hand-rolled validation (kept dependency-light), Vitest + Testing Library for unit tests, Playwright for E2E, npm.

## Global Constraints

- No real payment processor — checkout ends at an order confirmation, never a payment form. (spec: Fora do escopo)
- No admin panel — products are inserted through a generated SQL seed script, never a UI. (spec: Modelo de dados)
- English only, no i18n. (spec: Marca e conteúdo)
- Browsing the full catalog never requires an account; only `/checkout` requires an authenticated session, redirecting to `/login?redirect=/checkout` otherwise. (spec: Páginas / fluxo)
- `cart_items`, `orders`, `order_items` are RLS-protected to their own `user_id`; `categories` and `products` are publicly readable. (spec: Modelo de dados)
- Product photos are downloaded once and committed as static files under `public/images/` — no runtime calls to Unsplash/Pexels. (spec: Marca e conteúdo)
- Brand name is "Wren & Oak", wordmark is plain text/typography, never a generated logo image. (spec: Marca e conteúdo)
- No wishlist, reviews, or search. (spec: Fora do escopo)
- Three things require the user's own accounts and cannot be done by an implementer: creating the Supabase project, creating the Meta for Developers app for Facebook Login, and creating OAuth client credentials in Google Cloud Console for Google Login. All three are documented with exact steps in the README (Task 15) rather than performed in code.

---

## File Structure

```
package.json, tsconfig.json, next.config.ts, tailwind.config.ts, postcss.config.js
vitest.config.ts, vitest.setup.ts, playwright.config.ts
.env.local.example

supabase/
  migrations/0001_init.sql
  seed/products.sql              (generated — do not hand-edit)

scripts/
  generate-seed-sql.ts

src/
  middleware.ts

  data/
    seed-products.ts             (single source of truth for catalog content)
    seed-products.test.ts

  app/
    layout.tsx
    globals.css
    page.tsx                     (home)
    [category]/page.tsx          (clothing | furniture | toys | automotive)
    products/[slug]/page.tsx
    cart/page.tsx
    checkout/page.tsx
    order-confirmation/[id]/page.tsx
    login/page.tsx
    signup/page.tsx
    about/page.tsx
    contact/page.tsx
    auth/callback/route.ts

  components/
    site-header.tsx
    site-header.test.tsx
    site-footer.tsx
    hero-carousel.tsx
    hero-carousel.test.tsx
    product-card.tsx
    add-to-cart-button.tsx
    cart-sync.tsx
    login-form.tsx
    signup-form.tsx
    oauth-login-button.tsx
    checkout-form.tsx

  lib/
    supabase/client.ts
    supabase/server.ts
    format.ts
    format.test.ts
    data/categories.ts
    data/categories.test.ts
    data/products.ts
    data/products.test.ts
    auth/validation.ts
    auth/validation.test.ts
    auth/redirect.ts
    auth/redirect.test.ts
    auth/actions.ts
    cart/totals.ts
    cart/totals.test.ts
    cart/local-cart.ts
    cart/local-cart.test.ts
    cart/actions.ts
    orders/validate.ts
    orders/validate.test.ts
    orders/actions.ts

public/
  images/hero/{storefront,clothing,furniture,toys}.jpg
  images/departments/{clothing,furniture,toys,automotive}.jpg
  images/products/{merino-rib-cardigan,everyday-crew-tee,emerald-velvet-sofa,tufted-reading-sofa,heirloom-wooden-train-set,building-brick-set,leather-steering-wheel-cover,ceramic-spray-detailer}.jpg

e2e/
  catalog-and-checkout.spec.ts
  oauth-login.spec.ts

README.md                        (rewritten in Task 15)
myStore/                         (deleted in Task 15)
```

Route decision: the spec lists `/toys`, `/clothing`, `/furniture`, `/automotive` as four separate routes. They're implemented as one dynamic `app/[category]/page.tsx` route with a `generateStaticParams`/`notFound()` guard against the fixed 4-slug set, instead of four near-identical files — same URLs, one file to maintain.

---

### Task 1: Project scaffold, Tailwind, Vitest

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.js`
- Create: `vitest.config.ts`, `vitest.setup.ts`
- Create: `src/app/layout.tsx` (temporary minimal version — replaced in Task 2), `src/app/page.tsx` (temporary), `src/app/globals.css` (temporary)
- Create: `.gitignore`, `.env.local.example`
- Test: `src/lib/format.test.ts`, `src/lib/format.ts`

**Interfaces:**
- Produces: `formatPrice(cents: number): string` — used by every price display in later tasks.

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "wren-and-oak",
  "private": true,
  "version": "0.1.0",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "seed:sql": "tsx scripts/generate-seed-sql.ts"
  },
  "dependencies": {
    "next": "^15.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "@supabase/supabase-js": "^2.45.0",
    "@supabase/ssr": "^0.5.0"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "@types/node": "^20.14.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "vitest": "^2.0.0",
    "@vitejs/plugin-react": "^4.3.0",
    "jsdom": "^25.0.0",
    "@testing-library/react": "^16.0.0",
    "@testing-library/jest-dom": "^6.5.0",
    "@playwright/test": "^1.47.0",
    "tsx": "^4.19.0"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run: `npm install`
Expected: lockfile created, no errors.

- [ ] **Step 3: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules", "e2e"]
}
```

- [ ] **Step 4: Write `next.config.ts`**

```ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {}

export default nextConfig
```

- [ ] **Step 5: Write `tailwind.config.ts` and `postcss.config.js`**

`tailwind.config.ts`:

```ts
import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ground: 'var(--ground)',
        'ground-raised': 'var(--ground-raised)',
        card: 'var(--card)',
        ink: 'var(--ink)',
        'ink-soft': 'var(--ink-soft)',
        line: 'var(--line)',
        accent: 'var(--accent)',
        'accent-strong': 'var(--accent-strong)',
        'accent-ink': 'var(--accent-ink)',
        moss: 'var(--moss)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Arial Narrow', 'sans-serif'],
        body: ['var(--font-body)', 'Georgia', 'serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}

export default config
```

`postcss.config.js`:

```js
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

- [ ] **Step 6: Write placeholder app shell**

`src/app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --ground: #ede7da;
  --ground-raised: #e1d9c7;
  --card: #f6f3e9;
  --ink: #211f1b;
  --ink-soft: #5c584e;
  --line: rgba(33, 31, 27, 0.15);
  --accent: #3e5468;
  --accent-strong: #2c3e4e;
  --accent-ink: #f3efe4;
  --moss: #5b6650;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    --ground: #1c1b18;
    --ground-raised: #242320;
    --card: #232220;
    --ink: #ebe5d8;
    --ink-soft: #b4ac9c;
    --line: rgba(235, 229, 216, 0.14);
    --accent: #8ca4b6;
    --accent-strong: #a9becc;
    --accent-ink: #1c1b18;
    --moss: #93a47f;
  }
}

body {
  background: var(--ground);
  color: var(--ink);
}
```

`src/app/layout.tsx` (minimal for now, replaced in Task 2):

```tsx
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Wren & Oak',
  description: 'Considered goods for a whole life.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
```

`src/app/page.tsx` (placeholder, replaced in Task 8):

```tsx
export default function HomePage() {
  return <main className="p-8">Wren &amp; Oak — coming together.</main>
}
```

- [ ] **Step 7: Write `.gitignore`**

```
node_modules/
.next/
.env.local
playwright-report/
test-results/
```

- [ ] **Step 8: Write `.env.local.example`**

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

- [ ] **Step 9: Verify the app boots**

Run: `npm run build`
Expected: build succeeds with no type errors.

- [ ] **Step 10: Write the first Vitest test (`src/lib/format.test.ts`)**

```ts
import { describe, it, expect } from 'vitest'
import { formatPrice } from './format'

describe('formatPrice', () => {
  it('formats whole dollars', () => {
    expect(formatPrice(14800)).toBe('$148.00')
  })

  it('formats cents that need padding', () => {
    expect(formatPrice(3900)).toBe('$39.00')
  })

  it('formats zero', () => {
    expect(formatPrice(0)).toBe('$0.00')
  })
})
```

- [ ] **Step 11: Write `vitest.config.ts` and `vitest.setup.ts`**

`vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    exclude: ['e2e/**', 'node_modules/**'],
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
})
```

`vitest.setup.ts`:

```ts
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 12: Run the test to verify it fails**

Run: `npm test`
Expected: FAIL — `Cannot find module './format'` (file doesn't exist yet).

- [ ] **Step 13: Implement `src/lib/format.ts`**

```ts
export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}
```

- [ ] **Step 14: Run the test to verify it passes**

Run: `npm test`
Expected: PASS — 3 tests.

- [ ] **Step 15: Commit**

```bash
git add package.json package-lock.json tsconfig.json next.config.ts tailwind.config.ts postcss.config.js vitest.config.ts vitest.setup.ts .gitignore .env.local.example src/app/layout.tsx src/app/page.tsx src/app/globals.css src/lib/format.ts src/lib/format.test.ts
git commit -m "Scaffold Next.js app with Tailwind and Vitest"
```

---

### Task 2: Design tokens, fonts, header, footer

> Note: the design sample used "Big Shoulders Display" for headings, but Next.js 15.5's `next/font/google` does not export that family (verified against the installed package — `next build` fails with "no exported member 'Big_Shoulders_Display'"). This plan uses **Oswald** instead: a condensed, bold uppercase sans with the same industrial/heritage character, and just as available via `next/font/google`. Every other design token (palette, Lora body, IBM Plex Mono) is unchanged.

**Files:**
- Modify: `src/app/layout.tsx`
- Create: `src/components/site-header.tsx`, `src/components/site-header.test.tsx`
- Create: `src/components/site-footer.tsx`

**Interfaces:**
- Consumes: nothing new from earlier tasks.
- Produces: `<SiteHeader isAuthenticated: boolean, cartCount: number>`, `<SiteFooter />` — used by `layout.tsx` and reused as-is by every page task from here on.

- [ ] **Step 1: Write the failing test (`src/components/site-header.test.tsx`)**

```tsx
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SiteHeader } from './site-header'

describe('SiteHeader', () => {
  it('lists all four departments', () => {
    render(<SiteHeader isAuthenticated={false} cartCount={0} />)
    ;['Clothing', 'Furniture', 'Toys', 'Automotive'].forEach((label) => {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0)
    })
  })

  it('shows Log in when signed out and Account when signed in', () => {
    const { rerender } = render(<SiteHeader isAuthenticated={false} cartCount={0} />)
    expect(screen.getAllByText('Log in').length).toBeGreaterThan(0)

    rerender(<SiteHeader isAuthenticated={true} cartCount={0} />)
    expect(screen.getAllByText('Account').length).toBeGreaterThan(0)
  })

  it('shows the cart count and opens the mobile menu on toggle', () => {
    render(<SiteHeader isAuthenticated={false} cartCount={2} />)
    expect(screen.getAllByText(/Cart · 2/).length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: /menu/i }))
    expect(document.getElementById('mobile-menu')).toBeInTheDocument()
  })
})
```

Note: the desktop `<nav aria-label="Departments">` and the mobile one share the same accessible name, and jsdom doesn't apply Tailwind's `hidden` class (no real CSS engine), so both are simultaneously query-visible once the mobile menu opens — `getByRole('navigation', { name: /departments/i })` would throw "found multiple elements." Scope the assertion to the mobile nav's `id="mobile-menu"` instead, as above. Do **not** add `aria-hidden="true"` to the desktop nav to work around this — that hides real navigation from assistive technology on desktop, where the desktop nav is the one actually visible.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/site-header.test.tsx`
Expected: FAIL — `Cannot find module './site-header'`.

- [ ] **Step 3: Implement `src/components/site-header.tsx`**

```tsx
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
        <nav className="hidden gap-8 text-sm uppercase tracking-wide md:flex" aria-label="Departments">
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/site-header.test.tsx`
Expected: PASS — 3 tests.

- [ ] **Step 5: Write `src/components/site-footer.tsx`**

```tsx
import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-14 text-sm sm:grid-cols-2 md:grid-cols-4">
        <div>
          <h5 className="mb-3 font-mono text-xs uppercase tracking-wide text-ink-soft">Our store</h5>
          <p>265 Yorkland Blvd #400</p>
          <p>North York, ON M2J 1S5</p>
        </div>
        <div>
          <h5 className="mb-3 font-mono text-xs uppercase tracking-wide text-ink-soft">Departments</h5>
          <ul className="flex flex-col gap-1">
            <li><Link href="/clothing">Clothing</Link></li>
            <li><Link href="/furniture">Furniture</Link></li>
            <li><Link href="/toys">Toys</Link></li>
            <li><Link href="/automotive">Automotive</Link></li>
          </ul>
        </div>
        <div>
          <h5 className="mb-3 font-mono text-xs uppercase tracking-wide text-ink-soft">Store</h5>
          <ul className="flex flex-col gap-1">
            <li><Link href="/about">About</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h5 className="mb-3 font-mono text-xs uppercase tracking-wide text-ink-soft">Follow</h5>
          <ul className="flex flex-col gap-1">
            <li><a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a></li>
            <li><a href="https://facebook.com" target="_blank" rel="noreferrer">Facebook</a></li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
```

- [ ] **Step 6: Wire fonts and the header/footer into the root layout**

Replace `src/app/layout.tsx`:

```tsx
import type { Metadata } from 'next'
import { Oswald, Lora, IBM_Plex_Mono } from 'next/font/google'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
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
        <SiteHeader isAuthenticated={Boolean(user)} cartCount={cartCount} />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  )
}
```

This references `@/lib/supabase/server`, built in Task 5 — leave this edit for the end of Task 5 (see Task 5 Step 6), not now. For this task, stop after Step 5 and use the simple version below so the build stays green until Task 5 lands.

Replace `src/app/layout.tsx` with this build-safe version instead:

```tsx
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
```

- [ ] **Step 7: Verify the app still builds and tests pass**

Run: `npm test && npm run build`
Expected: all tests PASS, build succeeds.

- [ ] **Step 8: Commit**

```bash
git add src/app/layout.tsx src/components/site-header.tsx src/components/site-header.test.tsx src/components/site-footer.tsx
git commit -m "Add Wren & Oak fonts, header, and footer"
```

---

### Task 3: Supabase schema migration

**Files:**
- Create: `supabase/migrations/0001_init.sql`
- Test: `supabase/migrations/0001_init.test.ts`

**Interfaces:**
- Produces: the `categories`, `products`, `cart_items`, `orders`, `order_items` tables and their RLS policies, as documented in the spec's data model. Every later task that touches Supabase depends on these exact table/column names.

- [ ] **Step 1: Write the failing test**

`supabase/migrations/0001_init.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const sql = readFileSync(path.join(__dirname, '0001_init.sql'), 'utf-8')

describe('0001_init.sql', () => {
  it('creates all five tables from the spec', () => {
    for (const table of ['categories', 'products', 'cart_items', 'orders', 'order_items']) {
      expect(sql).toMatch(new RegExp(`create table ${table}`))
    }
  })

  it('enables row level security on the user-owned tables', () => {
    for (const table of ['cart_items', 'orders', 'order_items']) {
      expect(sql).toMatch(new RegExp(`alter table ${table} enable row level security`))
    }
  })

  it('makes categories and products publicly readable', () => {
    expect(sql).toMatch(/create policy .* on categories for select using \(true\)/)
    expect(sql).toMatch(/create policy .* on products for select using \(true\)/)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run supabase/migrations/0001_init.test.ts`
Expected: FAIL — `ENOENT: no such file or directory, open '.../0001_init.sql'`.

- [ ] **Step 3: Write `supabase/migrations/0001_init.sql`**

```sql
create extension if not exists "pgcrypto";

create table categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null
);

create table products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories(id) on delete cascade,
  slug text not null unique,
  name text not null,
  description text not null,
  price_cents integer not null check (price_cents > 0),
  image_url text not null,
  rating numeric(2, 1) not null default 0,
  rating_count integer not null default 0,
  stock integer not null default 0
);

create table cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  unique (user_id, product_id)
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'placed',
  shipping_name text not null,
  shipping_address text not null,
  subtotal_cents integer not null,
  tax_cents integer not null,
  total_cents integer not null,
  created_at timestamptz not null default now()
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null
);

alter table categories enable row level security;
alter table products enable row level security;
alter table cart_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

create policy "categories are publicly readable" on categories for select using (true);
create policy "products are publicly readable" on products for select using (true);

create policy "users manage their own cart" on cart_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users read their own orders" on orders
  for select using (auth.uid() = user_id);
create policy "users create their own orders" on orders
  for insert with check (auth.uid() = user_id);

create policy "users read their own order items" on order_items
  for select using (
    exists (select 1 from orders where orders.id = order_items.order_id and orders.user_id = auth.uid())
  );
create policy "users create their own order items" on order_items
  for insert with check (
    exists (select 1 from orders where orders.id = order_items.order_id and orders.user_id = auth.uid())
  );
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run supabase/migrations/0001_init.test.ts`
Expected: PASS — 3 tests.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/0001_init.sql supabase/migrations/0001_init.test.ts
git commit -m "Add Supabase schema migration with RLS"
```

---

### Task 4: Seed data, seed SQL generator, product photography

**Files:**
- Create: `src/data/seed-products.ts`, `src/data/seed-products.test.ts`
- Create: `scripts/generate-seed-sql.ts`
- Create: `public/images/hero/storefront.jpg`, `public/images/hero/clothing.jpg`, `public/images/hero/furniture.jpg`, `public/images/hero/toys.jpg`
- Create: `public/images/departments/{clothing,furniture,toys,automotive}.jpg`
- Create: `public/images/products/{merino-rib-cardigan,everyday-crew-tee,emerald-velvet-sofa,tufted-reading-sofa,heirloom-wooden-train-set,building-brick-set,leather-steering-wheel-cover,ceramic-spray-detailer}.jpg`
- Create: `supabase/seed/products.sql` (generated by Step 6, not hand-written)

**Interfaces:**
- Produces: `seedCategories`, `seedProducts: SeedProduct[]` — the catalog content every later page renders in dev/E2E.

- [ ] **Step 1: Download the product photography**

All photos are real, freely licensed (Unsplash License — no attribution required) stock photography, already verified to load and match their department.

Run:

```bash
mkdir -p public/images/hero public/images/departments public/images/products

curl -sL -o public/images/hero/storefront.jpg "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=1200&h=1500&fit=crop&q=80&auto=format"
curl -sL -o public/images/hero/clothing.jpg "https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200&h=1500&fit=crop&q=80&auto=format"
curl -sL -o public/images/hero/furniture.jpg "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1200&h=1500&fit=crop&q=80&auto=format"
curl -sL -o public/images/hero/toys.jpg "https://images.unsplash.com/photo-1558877385-81a1c7e67d72?w=1200&h=1500&fit=crop&q=80&auto=format"

curl -sL -o public/images/departments/clothing.jpg "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&h=800&fit=crop&q=80&auto=format"
curl -sL -o public/images/departments/furniture.jpg "https://images.unsplash.com/photo-1567016432779-094069958ea5?w=800&h=800&fit=crop&q=80&auto=format"
curl -sL -o public/images/departments/toys.jpg "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&h=800&fit=crop&q=80&auto=format"
curl -sL -o public/images/departments/automotive.jpg "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=800&h=800&fit=crop&q=80&auto=format"

curl -sL -o public/images/products/merino-rib-cardigan.jpg "https://images.unsplash.com/photo-1445205170230-053b83016050?w=900&h=1125&fit=crop&q=80&auto=format"
curl -sL -o public/images/products/everyday-crew-tee.jpg "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=900&h=1125&fit=crop&q=80&auto=format"
curl -sL -o public/images/products/emerald-velvet-sofa.jpg "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&h=1125&fit=crop&q=80&auto=format"
curl -sL -o public/images/products/tufted-reading-sofa.jpg "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=900&h=1125&fit=crop&q=80&auto=format"
curl -sL -o public/images/products/heirloom-wooden-train-set.jpg "https://images.unsplash.com/photo-1558877385-81a1c7e67d72?w=900&h=1125&fit=crop&q=80&auto=format"
curl -sL -o public/images/products/building-brick-set.jpg "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=900&h=1125&fit=crop&q=80&auto=format"
curl -sL -o public/images/products/leather-steering-wheel-cover.jpg "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=900&h=1125&fit=crop&q=80&auto=format"
curl -sL -o public/images/products/ceramic-spray-detailer.jpg "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=900&h=1125&fit=crop&q=80&auto=format"
```

Expected: 16 JPEG files download successfully (`file public/images/**/*.jpg` reports JPEG image data for each).

- [ ] **Step 2: Write the failing test**

`src/data/seed-products.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { seedCategories, seedProducts } from './seed-products'

const BANNED_PHRASES = [
  'unique, authentic',
  'we sell not only',
  'quality products',
  'nice and easy',
  'happy hour and more',
]

describe('seedCategories', () => {
  it('matches the four categories from the spec', () => {
    expect(seedCategories.map((c) => c.slug).sort()).toEqual(
      ['automotive', 'clothing', 'furniture', 'toys'].sort()
    )
  })
})

describe('seedProducts', () => {
  it('has at least two products per category', () => {
    for (const category of seedCategories) {
      const count = seedProducts.filter((p) => p.categorySlug === category.slug).length
      expect(count).toBeGreaterThanOrEqual(2)
    }
  })

  it('has unique, kebab-case slugs', () => {
    const slugs = seedProducts.map((p) => p.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    }
  })

  it('has a positive price and specific, human-written descriptions', () => {
    for (const product of seedProducts) {
      expect(product.priceCents).toBeGreaterThan(0)
      expect(product.description.length).toBeGreaterThanOrEqual(40)
      for (const phrase of BANNED_PHRASES) {
        expect(product.description.toLowerCase()).not.toContain(phrase)
      }
    }
  })

  it('points at an image file that was actually downloaded', () => {
    for (const product of seedProducts) {
      const filePath = path.join(process.cwd(), 'public', product.imageUrl)
      expect(existsSync(filePath), `${product.imageUrl} should exist on disk`).toBe(true)
    }
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/data/seed-products.test.ts`
Expected: FAIL — `Cannot find module './seed-products'`.

- [ ] **Step 4: Write `src/data/seed-products.ts`**

```ts
export type CategorySlug = 'clothing' | 'furniture' | 'toys' | 'automotive'

export type SeedCategory = { slug: CategorySlug; name: string }

export const seedCategories: SeedCategory[] = [
  { slug: 'clothing', name: 'Clothing' },
  { slug: 'furniture', name: 'Furniture' },
  { slug: 'toys', name: 'Toys' },
  { slug: 'automotive', name: 'Automotive' },
]

export type SeedProduct = {
  slug: string
  name: string
  categorySlug: CategorySlug
  description: string
  priceCents: number
  imageUrl: string
  rating: number
  ratingCount: number
  stock: number
}

export const seedProducts: SeedProduct[] = [
  {
    slug: 'merino-rib-cardigan',
    name: 'Merino Rib Cardigan',
    categorySlug: 'clothing',
    description:
      'Fisherman-rib knit in 100% merino, cut long enough to wear over a shirt without bunching. Five-button placket, ribbed cuffs that actually stay put.',
    priceCents: 14800,
    imageUrl: '/images/products/merino-rib-cardigan.jpg',
    rating: 4.6,
    ratingCount: 212,
    stock: 18,
  },
  {
    slug: 'everyday-crew-tee',
    name: 'Everyday Crew Tee, 3-Pack',
    categorySlug: 'clothing',
    description:
      'Midweight combed cotton, pre-shrunk so the fit you try on is the fit you keep. One pack, three colors: white, heather grey, black.',
    priceCents: 5800,
    imageUrl: '/images/products/everyday-crew-tee.jpg',
    rating: 4.4,
    ratingCount: 389,
    stock: 40,
  },
  {
    slug: 'emerald-velvet-sofa',
    name: 'Emerald Velvet Sofa, 3-Seat',
    categorySlug: 'furniture',
    description:
      'Kiln-dried hardwood frame under a deep-pile velvet cover, feather-wrapped foam cushions. Legs are turned beech, not the pressboard kind.',
    priceCents: 129900,
    imageUrl: '/images/products/emerald-velvet-sofa.jpg',
    rating: 4.8,
    ratingCount: 76,
    stock: 5,
  },
  {
    slug: 'tufted-reading-sofa',
    name: 'Tufted Reading Sofa, Dove Grey',
    categorySlug: 'furniture',
    description:
      'Button-tufted back, rolled arms sized for an actual elbow. Frame is 8-way hand-tied, which is the part that matters after year three.',
    priceCents: 114900,
    imageUrl: '/images/products/tufted-reading-sofa.jpg',
    rating: 4.5,
    ratingCount: 54,
    stock: 7,
  },
  {
    slug: 'heirloom-wooden-train-set',
    name: 'Heirloom Wooden Train Set',
    categorySlug: 'toys',
    description:
      'Beechwood track and cars sized for small hands, finished with water-based lacquer. No batteries, no app, no charging cable to lose.',
    priceCents: 4200,
    imageUrl: '/images/products/heirloom-wooden-train-set.jpg',
    rating: 4.9,
    ratingCount: 301,
    stock: 60,
  },
  {
    slug: 'building-brick-set',
    name: '100-Piece Building Brick Set',
    categorySlug: 'toys',
    description:
      'Compatible with the bricks already in your bin. ABS plastic, rounded edges, sorted by color in a resealable box.',
    priceCents: 3200,
    imageUrl: '/images/products/building-brick-set.jpg',
    rating: 4.3,
    ratingCount: 522,
    stock: 85,
  },
  {
    slug: 'leather-steering-wheel-cover',
    name: 'Leather Steering Wheel Cover',
    categorySlug: 'automotive',
    description:
      'Hand-stitched top-grain leather over a padded core, sized for a 14.5-15 inch wheel. Grips better wet than the factory rubber does.',
    priceCents: 3900,
    imageUrl: '/images/products/leather-steering-wheel-cover.jpg',
    rating: 4.2,
    ratingCount: 164,
    stock: 50,
  },
  {
    slug: 'ceramic-spray-detailer',
    name: 'Ceramic Spray Detailer, 500ml',
    categorySlug: 'automotive',
    description:
      'SiO2 spray sealant you apply after a wash, buff off in under a minute. One bottle covers a sedan roughly eight times.',
    priceCents: 2400,
    imageUrl: '/images/products/ceramic-spray-detailer.jpg',
    rating: 4.6,
    ratingCount: 98,
    stock: 70,
  },
]
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/data/seed-products.test.ts`
Expected: PASS — 5 tests.

- [ ] **Step 6: Write and run the SQL generator**

`scripts/generate-seed-sql.ts`:

```ts
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { seedCategories, seedProducts } from '../src/data/seed-products'

function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}

const categoryRows = seedCategories
  .map((c) => `  (${sqlString(c.slug)}, ${sqlString(c.name)})`)
  .join(',\n')

const productStatements = seedProducts
  .map(
    (p) => `insert into products (category_id, slug, name, description, price_cents, image_url, rating, rating_count, stock)
values (
  (select id from categories where slug = ${sqlString(p.categorySlug)}),
  ${sqlString(p.slug)},
  ${sqlString(p.name)},
  ${sqlString(p.description)},
  ${p.priceCents},
  ${sqlString(p.imageUrl)},
  ${p.rating},
  ${p.ratingCount},
  ${p.stock}
)
on conflict (slug) do nothing;`
  )
  .join('\n\n')

const sql = `-- Generated by scripts/generate-seed-sql.ts — do not hand-edit.
-- Source of truth: src/data/seed-products.ts
insert into categories (slug, name) values
${categoryRows}
on conflict (slug) do nothing;

${productStatements}
`

const outPath = path.join(__dirname, '..', 'supabase', 'seed', 'products.sql')
writeFileSync(outPath, sql)
console.log(`Wrote ${outPath}`)
```

Run: `npx tsx scripts/generate-seed-sql.ts`
Expected: `Wrote .../supabase/seed/products.sql`, and the file contains 4 category inserts and 8 product inserts.

- [ ] **Step 7: Commit**

```bash
git add src/data/seed-products.ts src/data/seed-products.test.ts scripts/generate-seed-sql.ts supabase/seed/products.sql public/images
git commit -m "Add catalog seed data, SQL generator, and product photography"
```

---

### Task 5: Supabase client helpers, middleware, redirect guard

> Note: an earlier draft of this task placed the middleware at `middleware.ts` (repo root) and had both it and the root layout call Supabase unconditionally. Verified against the actual Next.js build: with a `src/app` directory, Next only discovers middleware at `src/middleware.ts` — a root-level file is silently never loaded (no `ƒ Middleware` build output, confirmed empirically). Separately, `npm run dev` plus a real request to `/` throws an **unhandled 500** the moment `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` are unset — which is this repo's exact starting state before the user completes Supabase setup in Task 15 — because `createServerClient` throws synchronously on missing credentials and nothing catches it. Both are fixed below: the middleware moves to `src/middleware.ts`, and both it and the root layout wrap their Supabase calls in try/catch so the site renders signed-out (not a crash) until Supabase is configured.

**Files:**
- Create: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`
- Create: `src/middleware.ts`
- Create: `src/lib/auth/redirect.ts`, `src/lib/auth/redirect.test.ts`
- Modify: `src/app/layout.tsx` (switch to the auth-aware version deferred from Task 2)

**Interfaces:**
- Produces: `createClient()` (browser, in `lib/supabase/client.ts`), `createClient()` (server/async, in `lib/supabase/server.ts`), `getRedirectTarget(value, fallback?): string`.
- Consumes: `env.NEXT_PUBLIC_SUPABASE_URL`, `env.NEXT_PUBLIC_SUPABASE_ANON_KEY` (from `.env.local`, not present until the user creates their Supabase project). The root layout and middleware catch the resulting error and render/pass through as signed-out; pages that actually need Supabase data (catalog, cart, etc., from later tasks) will still fail until it's configured — only the root layout and middleware, which wrap every request, are hardened here.

- [ ] **Step 1: Write the failing test**

`src/lib/auth/redirect.test.ts`:

```ts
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

  it('rejects inputs that a browser URL parser would resolve to a different origin', () => {
    expect(getRedirectTarget('/\\evil.example.com')).toBe('/')
    expect(getRedirectTarget('/\t/evil.example.com')).toBe('/')
    expect(getRedirectTarget('/\n/evil.example.com')).toBe('/')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/auth/redirect.test.ts`
Expected: FAIL — `Cannot find module './redirect'`.

- [ ] **Step 3: Implement `src/lib/auth/redirect.ts`**

> Note: a final whole-branch review found the prefix-check version of this
> function (`!raw.startsWith('/') || raw.startsWith('//')`) has an open-redirect
> bypass — browsers' URL parsers treat other inputs as protocol-relative too:
> a backslash right after the leading slash (`/\evil.example.com` — backslash
> normalizes to `/` for special schemes), or a value with a tab/newline that
> gets stripped before parsing (`/\t/evil.example.com` becomes
> `//evil.example.com`). The version below parses `raw` against a fixed
> internal base with the real URL parser instead of hand-rolled prefix
> checks, so anything that would actually resolve to a different origin gets
> caught by the origin comparison — this also means the explicit
> `raw.startsWith('//')` check is no longer needed (the origin check catches
> it too).

```ts
export function getRedirectTarget(
  value: string | string[] | undefined,
  fallback = '/'
): string {
  const raw = Array.isArray(value) ? value[0] : value
  if (!raw) return fallback
  if (!raw.startsWith('/')) return fallback

  try {
    const url = new URL(raw, 'http://internal.invalid')
    if (url.origin !== 'http://internal.invalid') return fallback
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return fallback
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/auth/redirect.test.ts`
Expected: PASS — 5 tests.

- [ ] **Step 5: Write the Supabase browser and server clients**

`src/lib/supabase/client.ts`:

```ts
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

`src/lib/supabase/server.ts`:

```ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // called from a Server Component render — middleware refreshes the session instead
          }
        },
      },
    }
  )
}
```

- [ ] **Step 6: Write `src/middleware.ts` to keep sessions fresh**

Note the path: `src/middleware.ts`, not a repo-root `middleware.ts` — with a `src/app` directory, Next.js only discovers middleware under `src/`.

```ts
import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            response = NextResponse.next({ request })
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    await supabase.auth.getUser()
  } catch {
    // Supabase isn't configured yet (missing env vars) or unreachable — let the request through unmodified.
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images).*)'],
}
```

- [ ] **Step 7: Switch `src/app/layout.tsx` to the auth-aware version**

```tsx
import type { Metadata } from 'next'
import { Oswald, Lora, IBM_Plex_Mono } from 'next/font/google'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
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
        <SiteHeader isAuthenticated={Boolean(user)} cartCount={cartCount} />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  )
}
```

- [ ] **Step 8: Verify tests, build, and an actual request all succeed**

Run: `npm test && npm run build`
Expected: all tests PASS, build succeeds.

Then verify the try/catch actually prevents a crash at request time (this is the point of Step 6/7's try/catch — a green build alone doesn't prove it, since static generation never reaches the Supabase call):

Run: `npm run dev` (in the background), then `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/`
Expected: `200`, not `500` — confirms the root layout renders signed-out instead of throwing when Supabase env vars are unset. Stop the dev server after checking.

- [ ] **Step 9: Commit**

```bash
git add src/lib/supabase/client.ts src/lib/supabase/server.ts src/middleware.ts src/lib/auth/redirect.ts src/lib/auth/redirect.test.ts src/app/layout.tsx
git commit -m "Add Supabase client/server helpers, session middleware, and redirect guard"
```

---

### Task 6: Auth — validation, server actions, login/signup pages, Facebook + Google buttons

> Note: every server action below wraps its `createClient()`/Supabase call in try/catch, returning a form-level error instead of throwing. Without this, submitting the login/signup form (or clicking an OAuth button) throws an unhandled exception the instant Supabase isn't configured — which is this repo's state until Task 15 — the same class of bug Task 5 fixed for the root layout and middleware. `redirect(...)` always stays outside the try/catch in every action (it works by throwing a special signal Next's router catches; wrapping it would swallow that signal and break the redirect).

**Files:**
- Create: `src/lib/auth/validation.ts`, `src/lib/auth/validation.test.ts`
- Create: `src/lib/auth/actions.ts`
- Create: `src/components/login-form.tsx`, `src/components/signup-form.tsx`, `src/components/oauth-login-button.tsx`
- Create: `src/app/login/page.tsx`, `src/app/signup/page.tsx`
- Create: `src/app/auth/callback/route.ts`

**Interfaces:**
- Consumes: `getRedirectTarget` (Task 5).
- Produces: `signInWithEmail(formData)`, `signUpWithEmail(formData)`, `signInWithFacebook(redirectTo)`, `signInWithGoogle(redirectTo)`, `signOut()` — all `'use server'`, all consumed later by `<CartSync>` (Task 11) indirectly through the same Supabase session.

- [ ] **Step 1: Write the failing test**

`src/lib/auth/validation.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/auth/validation.test.ts`
Expected: FAIL — `Cannot find module './validation'`.

- [ ] **Step 3: Implement `src/lib/auth/validation.ts`**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/auth/validation.test.ts`
Expected: PASS — 6 tests.

- [ ] **Step 5: Write the auth server actions**

`src/lib/auth/actions.ts`:

```ts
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

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { errors: { form: 'Incorrect email or password.' } }
  } catch {
    return { errors: { form: 'Sign-in is not available right now. Try again shortly.' } }
  }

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

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    })
    if (error) return { errors: { form: error.message } }
  } catch {
    return { errors: { form: 'Sign-up is not available right now. Try again shortly.' } }
  }

  redirect(redirectTo)
}

async function signInWithOAuthProvider(
  provider: 'facebook' | 'google',
  redirectTo: string
): Promise<AuthActionState | void> {
  const providerLabel = provider === 'facebook' ? 'Facebook' : 'Google'
  let url: string

  try {
    const supabase = await createClient()
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${siteUrl}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`,
      },
    })
    if (error || !data.url) {
      return { errors: { form: `${providerLabel} login is not configured yet.` } }
    }
    url = data.url
  } catch {
    return { errors: { form: `${providerLabel} login is not configured yet.` } }
  }

  redirect(url)
}

export async function signInWithFacebook(redirectTo: string): Promise<AuthActionState | void> {
  return signInWithOAuthProvider('facebook', redirectTo)
}

export async function signInWithGoogle(redirectTo: string): Promise<AuthActionState | void> {
  return signInWithOAuthProvider('google', redirectTo)
}

export async function signOut(): Promise<void> {
  try {
    const supabase = await createClient()
    await supabase.auth.signOut()
  } catch {
    // Supabase isn't configured yet — nothing to sign out of.
  }
  redirect('/')
}
```

Note: `redirect(...)` always sits OUTSIDE the try/catch in every function above. `next/navigation`'s `redirect()` works by throwing a special digest error that Next's rendering pipeline catches — calling it inside a try/catch here would swallow that signal and break the redirect. Only the Supabase calls that can genuinely throw (missing/invalid project credentials) go inside try/catch.

- [ ] **Step 6: Write the login and signup form components**

`src/components/login-form.tsx`:

```tsx
'use client'

import { useActionState } from 'react'
import { signInWithEmail, type AuthActionState } from '@/lib/auth/actions'
import { OAuthLoginButton } from '@/components/oauth-login-button'

const initialState: AuthActionState = { errors: {} }

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const [state, formAction, pending] = useActionState(signInWithEmail, initialState)

  return (
    <div className="flex flex-col gap-6">
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="redirect" value={redirectTo} />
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
          {pending ? 'Signing in…' : 'Log in'}
        </button>
      </form>
      <div className="flex flex-col gap-2">
        <OAuthLoginButton provider="facebook" redirectTo={redirectTo} />
        <OAuthLoginButton provider="google" redirectTo={redirectTo} />
      </div>
    </div>
  )
}
```

`src/components/signup-form.tsx`:

```tsx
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
```

`src/components/oauth-login-button.tsx`:

```tsx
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
```

- [ ] **Step 7: Write the login and signup pages**

`src/app/login/page.tsx`:

```tsx
import { LoginForm } from '@/components/login-form'
import { getRedirectTarget } from '@/lib/auth/redirect'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>
}) {
  const params = await searchParams
  const redirectTo = getRedirectTarget(params.redirect)

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="mb-8 font-display text-4xl uppercase">Log in</h1>
      <LoginForm redirectTo={redirectTo} />
    </main>
  )
}
```

`src/app/signup/page.tsx`:

```tsx
import { SignupForm } from '@/components/signup-form'
import { getRedirectTarget } from '@/lib/auth/redirect'

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>
}) {
  const params = await searchParams
  const redirectTo = getRedirectTarget(params.redirect)

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="mb-8 font-display text-4xl uppercase">Create account</h1>
      <SignupForm redirectTo={redirectTo} />
    </main>
  )
}
```

- [ ] **Step 8: Write the OAuth callback route**

`src/app/auth/callback/route.ts`:

```ts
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
```

- [ ] **Step 9: Verify build and full test suite**

Run: `npm test && npm run build`
Expected: all tests PASS, build succeeds.

- [ ] **Step 10: Commit**

```bash
git add src/lib/auth/validation.ts src/lib/auth/validation.test.ts src/lib/auth/actions.ts src/components/login-form.tsx src/components/signup-form.tsx src/components/oauth-login-button.tsx src/app/login/page.tsx src/app/signup/page.tsx src/app/auth/callback/route.ts
git commit -m "Add email, Facebook, and Google auth: validation, server actions, login/signup pages"
```

---

### Task 7: Catalog data access

**Files:**
- Create: `src/lib/data/categories.ts`, `src/lib/data/categories.test.ts`
- Create: `src/lib/data/products.ts`, `src/lib/data/products.test.ts`

**Interfaces:**
- Consumes: `createClient()` from `@/lib/supabase/server` (Task 5).
- Produces: `isValidCategorySlug(slug): slug is CategorySlug`, `getCategories()`, `getProductsByCategory(slug)`, `getProductBySlug(slug)`, `getFeaturedProducts(limit?)` — consumed by the home, category, and product pages (Tasks 8-9).

- [ ] **Step 1: Write the failing test for categories**

`src/lib/data/categories.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { isValidCategorySlug } from './categories'

describe('isValidCategorySlug', () => {
  it('accepts the four known categories', () => {
    for (const slug of ['clothing', 'furniture', 'toys', 'automotive']) {
      expect(isValidCategorySlug(slug)).toBe(true)
    }
  })

  it('rejects anything else', () => {
    expect(isValidCategorySlug('electronics')).toBe(false)
    expect(isValidCategorySlug('')).toBe(false)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/data/categories.test.ts`
Expected: FAIL — `Cannot find module './categories'`.

- [ ] **Step 3: Implement `src/lib/data/categories.ts`**

```ts
import { createClient } from '@/lib/supabase/server'

export type Category = { id: string; slug: string; name: string }

const VALID_CATEGORY_SLUGS = ['clothing', 'furniture', 'toys', 'automotive'] as const
export type CategorySlug = (typeof VALID_CATEGORY_SLUGS)[number]

export function isValidCategorySlug(slug: string): slug is CategorySlug {
  return (VALID_CATEGORY_SLUGS as readonly string[]).includes(slug)
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.from('categories').select('id, slug, name').order('name')
  if (error) throw error
  return data
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/data/categories.test.ts`
Expected: PASS — 2 tests.

- [ ] **Step 5: Write the failing test for products**

`src/lib/data/products.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest'

const mockOrder = vi.fn()
const mockEq = vi.fn(() => ({ order: mockOrder }))
const mockSelect = vi.fn(() => ({ eq: mockEq }))
const mockFrom = vi.fn(() => ({ select: mockSelect }))

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ from: mockFrom }),
}))

const { getProductsByCategory } = await import('./products')

describe('getProductsByCategory', () => {
  it('filters by category slug and maps snake_case rows to camelCase', async () => {
    mockOrder.mockResolvedValueOnce({
      data: [
        {
          id: '1',
          slug: 'heirloom-wooden-train-set',
          name: 'Heirloom Wooden Train Set',
          description: 'Beechwood track and cars sized for small hands.',
          price_cents: 4200,
          image_url: '/images/products/heirloom-wooden-train-set.jpg',
          rating: 4.9,
          rating_count: 301,
          stock: 60,
          categories: { slug: 'toys' },
        },
      ],
      error: null,
    })

    const result = await getProductsByCategory('toys')

    expect(mockFrom).toHaveBeenCalledWith('products')
    expect(mockEq).toHaveBeenCalledWith('categories.slug', 'toys')
    expect(result).toEqual([
      {
        id: '1',
        slug: 'heirloom-wooden-train-set',
        name: 'Heirloom Wooden Train Set',
        description: 'Beechwood track and cars sized for small hands.',
        priceCents: 4200,
        imageUrl: '/images/products/heirloom-wooden-train-set.jpg',
        rating: 4.9,
        ratingCount: 301,
        stock: 60,
        categorySlug: 'toys',
      },
    ])
  })
})
```

- [ ] **Step 6: Run test to verify it fails**

Run: `npx vitest run src/lib/data/products.test.ts`
Expected: FAIL — `Cannot find module './products'`.

- [ ] **Step 7: Implement `src/lib/data/products.ts`**

```ts
import { createClient } from '@/lib/supabase/server'
import type { CategorySlug } from '@/lib/data/categories'

export type Product = {
  id: string
  slug: string
  name: string
  description: string
  priceCents: number
  imageUrl: string
  rating: number
  ratingCount: number
  stock: number
  categorySlug: string
}

const PRODUCT_COLUMNS =
  'id, slug, name, description, price_cents, image_url, rating, rating_count, stock, categories!inner(slug)'

type ProductRow = {
  id: string
  slug: string
  name: string
  description: string
  price_cents: number
  image_url: string
  rating: number
  rating_count: number
  stock: number
  categories: { slug: string }
}

function mapProductRow(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    priceCents: row.price_cents,
    imageUrl: row.image_url,
    rating: Number(row.rating),
    ratingCount: row.rating_count,
    stock: row.stock,
    categorySlug: row.categories.slug,
  }
}

export async function getProductsByCategory(categorySlug: CategorySlug): Promise<Product[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('categories.slug', categorySlug)
    .order('name')
  if (error) throw error
  return (data ?? []).map(mapProductRow)
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return data ? mapProductRow(data) : null
}

export async function getFeaturedProducts(limit = 4): Promise<Product[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_COLUMNS)
    .order('rating', { ascending: false })
    .limit(limit)
    .retry(false)
  if (error) throw error
  return (data ?? []).map(mapProductRow)
}
```

`.retry(false)` was added during Task 14: the home page (Task 8) calls this function and needs to fail fast when Supabase is unreachable, not just fail eventually. Without it, `@supabase/supabase-js`'s postgrest client retries an idempotent GET up to 3 times with backoff (~7s total) before surfacing the error — Task 8's try/catch would still catch it, but only after that multi-second hang, which is bad for a page every visitor lands on and made Task 14's E2E tests time out. `getProductsByCategory`/`getProductBySlug` don't need this: they're used on pages that already accept slower/thrown failures when Supabase has no data (an unavoidable state for a catalog page), not ones that need to degrade instantly like the home page.

- [ ] **Step 8: Run test to verify it passes**

Run: `npx vitest run src/lib/data/products.test.ts`
Expected: PASS — 1 test.

- [ ] **Step 9: Commit**

```bash
git add src/lib/data/categories.ts src/lib/data/categories.test.ts src/lib/data/products.ts src/lib/data/products.test.ts
git commit -m "Add catalog data-access layer for categories and products"
```

---

### Task 8: Home page with hero carousel

**Files:**
- Create: `src/components/hero-carousel.tsx`, `src/components/hero-carousel.test.tsx`
- Create: `src/components/product-card.tsx`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `getFeaturedProducts()` (Task 7), `formatPrice()` (Task 1).
- Produces: `<HeroCarousel slides>`, `<ProductCard product>` — `ProductCard` is reused by the category page in Task 9.

- [ ] **Step 1: Write the failing test**

`src/components/hero-carousel.test.tsx`:

```tsx
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { HeroCarousel } from './hero-carousel'

const slides = [
  { src: '/images/hero/storefront.jpg', alt: 'Storefront', caption: 'Flagship, front room' },
  { src: '/images/hero/clothing.jpg', alt: 'Clothing rack', caption: 'New season knitwear' },
  { src: '/images/hero/furniture.jpg', alt: 'Sofa', caption: 'Solid oak, delivered flat' },
]

describe('HeroCarousel', () => {
  it('shows the first slide caption initially', () => {
    render(<HeroCarousel slides={slides} />)
    expect(screen.getByText('Flagship, front room')).toBeInTheDocument()
  })

  it('advances to the next slide on next click', () => {
    render(<HeroCarousel slides={slides} />)
    fireEvent.click(screen.getByRole('button', { name: /next slide/i }))
    expect(screen.getByText('New season knitwear')).toBeInTheDocument()
  })

  it('wraps from the last slide back to the first', () => {
    render(<HeroCarousel slides={slides} />)
    fireEvent.click(screen.getByRole('button', { name: /previous slide/i }))
    expect(screen.getByText('Solid oak, delivered flat')).toBeInTheDocument()
  })

  it('jumps to a slide when its dot is clicked', () => {
    render(<HeroCarousel slides={slides} />)
    fireEvent.click(screen.getByRole('button', { name: 'Slide 3' }))
    expect(screen.getByText('Solid oak, delivered flat')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/hero-carousel.test.tsx`
Expected: FAIL — `Cannot find module './hero-carousel'`.

- [ ] **Step 3: Implement `src/components/hero-carousel.tsx`**

```tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'

export type HeroSlide = { src: string; alt: string; caption: string }

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  function next() {
    setIndex((current) => (current + 1) % slides.length)
  }

  function prev() {
    setIndex((current) => (current - 1 + slides.length) % slides.length)
  }

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return
    timerRef.current = setInterval(next, 4500)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [slides.length])

  function stop() {
    if (timerRef.current) clearInterval(timerRef.current)
  }

  return (
    <div
      className="relative aspect-[4/5] overflow-hidden border border-line bg-ground-raised"
      onMouseEnter={stop}
    >
      {slides.map((slide, i) => (
        <div
          key={slide.src}
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: i === index ? 1 : 0 }}
        >
          <Image src={slide.src} alt={slide.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" priority={i === 0} />
          <p className="absolute left-4 top-4 font-mono text-xs uppercase tracking-wide text-accent-ink" style={{ textShadow: '0 1px 6px rgba(0,0,0,0.5)' }}>
            {slide.caption}
          </p>
        </div>
      ))}

      <button
        type="button"
        aria-label="Previous slide"
        onClick={prev}
        className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-accent-ink"
      >
        ‹
      </button>
      <button
        type="button"
        aria-label="Next slide"
        onClick={next}
        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-accent-ink"
      >
        ›
      </button>

      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
        {slides.map((slide, i) => (
          <button
            key={slide.src}
            type="button"
            aria-label={`Slide ${i + 1}`}
            onClick={() => setIndex(i)}
            className="h-2 w-2 rounded-full border border-white/85"
            style={{ background: i === index ? '#F3EFE4' : 'rgba(255,255,255,0.25)' }}
          />
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/hero-carousel.test.tsx`
Expected: PASS — 4 tests.

- [ ] **Step 5: Write `src/components/product-card.tsx`**

```tsx
import Link from 'next/link'
import Image from 'next/image'
import { formatPrice } from '@/lib/format'
import type { Product } from '@/lib/data/products'

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/products/${product.slug}`} className="flex flex-col border border-line bg-card">
      <div className="relative aspect-[3/4]">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="(min-width: 768px) 25vw, 50vw"
          className="object-cover"
        />
      </div>
      <div className="flex flex-col gap-1 p-4">
        <span className="font-mono text-xs uppercase tracking-wide text-ink-soft">
          {product.categorySlug}
        </span>
        <span className="text-base">{product.name}</span>
        <span className="font-mono text-sm text-ink-soft">{formatPrice(product.priceCents)}</span>
      </div>
    </Link>
  )
}
```

- [ ] **Step 6: Wire the home page**

`src/app/page.tsx`:

```tsx
import Link from 'next/link'
import { HeroCarousel } from '@/components/hero-carousel'
import { ProductCard } from '@/components/product-card'
import { getFeaturedProducts, type Product } from '@/lib/data/products'

const HERO_SLIDES = [
  { src: '/images/hero/storefront.jpg', alt: 'Wren & Oak flagship interior', caption: 'Flagship, front room' },
  { src: '/images/hero/clothing.jpg', alt: 'Clothing rack', caption: 'New season knitwear' },
  { src: '/images/hero/furniture.jpg', alt: 'Sofa in a living room', caption: 'Solid oak, delivered flat' },
  { src: '/images/hero/toys.jpg', alt: 'Wooden train set', caption: 'Wooden play, no batteries' },
]

export default async function HomePage() {
  let featured: Product[] = []
  try {
    featured = await getFeaturedProducts(4)
  } catch {
    // Supabase isn't configured/reachable — show the hero without featured products.
  }

  return (
    <main>
      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-2 md:items-center">
        <div>
          <p className="mb-4 font-mono text-xs uppercase tracking-wide text-moss">Departments 01–04</p>
          <h1 className="font-display text-5xl uppercase leading-[0.95] md:text-6xl">
            Considered goods for a whole life.
          </h1>
          <p className="mt-6 max-w-md text-ink-soft">
            One catalog for what you wear, what furnishes your home, what your kids play with, and
            what gets you down the road.
          </p>
          <Link
            href="/clothing"
            className="mt-8 inline-block bg-ink px-7 py-3 text-sm uppercase tracking-wide text-ground"
          >
            Browse the catalog →
          </Link>
        </div>
        <HeroCarousel slides={HERO_SLIDES} />
      </section>

      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="mb-8 font-display text-3xl uppercase">New arrivals</h2>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
```

Note: an earlier draft called `getFeaturedProducts()` unguarded. Task 14 found this makes the home page fail — not instantly (which would at least be fast), but slowly: with placeholder-but-non-empty Supabase credentials (as used in Playwright's `webServer.env`), `@supabase/supabase-js` retries the unreachable host for several seconds before giving up, so `/` hangs and then 500s well past a typical test assertion timeout. With genuinely empty credentials (a fresh `git clone`, before Task 15's setup) it fails fast instead — but "fast crash" vs "slow crash" are both still a crash, on the page every visitor lands on first. The try/catch above makes both cases render the hero with no featured-products section instead, which is also just better production behavior if Supabase ever has a transient outage.

- [ ] **Step 7: Verify build and tests**

Run: `npm test && npm run build`
Expected: all tests PASS, build succeeds (home page will fail to fetch data at runtime until Supabase env vars + seed data exist — expected and documented in Task 15).

- [ ] **Step 8: Commit**

```bash
git add src/components/hero-carousel.tsx src/components/hero-carousel.test.tsx src/components/product-card.tsx src/app/page.tsx
git commit -m "Add home page with hero carousel and featured products"
```

---

### Task 9: Category listing page and product detail page

**Files:**
- Create: `src/app/[category]/page.tsx`
- Create: `src/app/products/[slug]/page.tsx`

**Interfaces:**
- Consumes: `isValidCategorySlug`, `getCategories` (Task 7), `getProductsByCategory`, `getProductBySlug` (Task 7), `ProductCard` (Task 8), `formatPrice` (Task 1). The `AddToCartButton` this page renders is built in Task 10 — stub it minimally here and finish it in Task 10.

- [ ] **Step 1: Write the category listing page**

`src/app/[category]/page.tsx`:

```tsx
import { notFound } from 'next/navigation'
import { isValidCategorySlug } from '@/lib/data/categories'
import { getProductsByCategory } from '@/lib/data/products'
import { ProductCard } from '@/components/product-card'

const CATEGORY_NAMES: Record<string, string> = {
  clothing: 'Clothing',
  furniture: 'Furniture',
  toys: 'Toys',
  automotive: 'Automotive',
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>
}) {
  const { category } = await params
  if (!isValidCategorySlug(category)) notFound()

  const products = await getProductsByCategory(category)

  return (
    <main className="mx-auto max-w-6xl px-6 py-16">
      <h1 className="mb-10 font-display text-4xl uppercase">{CATEGORY_NAMES[category]}</h1>
      {products.length === 0 ? (
        <p className="text-ink-soft">No products in this department yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  )
}
```

- [ ] **Step 2: Verify the route compiles**

Run: `npm run build`
Expected: build succeeds; `/clothing`, `/furniture`, `/toys`, `/automotive` all resolve to this route, anything else 404s.

- [ ] **Step 3: Write the product detail page**

`src/app/products/[slug]/page.tsx`:

```tsx
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { getProductBySlug } from '@/lib/data/products'
import { formatPrice } from '@/lib/format'
import { AddToCartButton } from '@/components/add-to-cart-button'
import { createClient } from '@/lib/supabase/server'

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) notFound()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <main className="mx-auto grid max-w-5xl gap-10 px-6 py-16 md:grid-cols-2">
      <div className="relative aspect-[4/5] border border-line bg-card">
        <Image src={product.imageUrl} alt={product.name} fill sizes="50vw" className="object-cover" />
      </div>
      <div>
        <span className="font-mono text-xs uppercase tracking-wide text-ink-soft">
          {product.categorySlug}
        </span>
        <h1 className="mt-2 font-display text-3xl uppercase">{product.name}</h1>
        <p className="mt-2 font-mono text-lg text-ink-soft">{formatPrice(product.priceCents)}</p>
        <p className="mt-6 max-w-prose text-ink-soft">{product.description}</p>
        <p className="mt-4 font-mono text-xs uppercase tracking-wide text-ink-soft">
          {product.stock > 0 ? `In stock — ${product.stock} left` : 'Out of stock'}
        </p>
        <div className="mt-8">
          <AddToCartButton product={product} isAuthenticated={Boolean(user)} />
        </div>
      </div>
    </main>
  )
}
```

- [ ] **Step 4: Verify build**

Run: `npm run build`
Expected: fails at this point with "Cannot find module '@/components/add-to-cart-button'" — that's expected; `AddToCartButton` is built in Task 10. Do not commit yet.

- [ ] **Step 5: Commit alongside Task 10**

Task 10's final commit includes these two files — see Task 10 Step 8. (Keeping the category and product pages uncommitted here avoids a broken intermediate commit; if using subagent-driven-development, hand this task off to Task 10's agent together, or `git add` these two files without committing until `AddToCartButton` exists.)

---

### Task 10: Cart logic — guest localStorage cart, totals, server actions, Add to Cart button

> Note: every mutating Supabase call in `src/lib/cart/actions.ts` below checks its returned `error` and throws if present (matching `getCart`'s existing pattern) — an earlier draft left `addToCart`/`updateCartItemQuantity`/`removeCartItem`/`mergeLocalCartIntoAccount` unchecked, so a Postgrest-level failure (RLS denial, a unique-constraint race from a double-click) would fail silently: no write, no error, `AddToCartButton` still shows "Added ✓". `AddToCartButton` below also wraps both its authenticated and guest branches in try/catch, showing an inline error message on failure instead of leaving the button in a silently-wrong state.

**Files:**
- Create: `src/lib/cart/totals.ts`, `src/lib/cart/totals.test.ts`
- Create: `src/lib/cart/local-cart.ts`, `src/lib/cart/local-cart.test.ts`
- Create: `src/lib/cart/actions.ts`
- Create: `src/components/add-to-cart-button.tsx`
- (from Task 9, now completed) `src/app/[category]/page.tsx`, `src/app/products/[slug]/page.tsx`

**Interfaces:**
- Produces: `calculateCartTotals(lines): {subtotalCents, taxCents, totalCents}`, `TAX_RATE`, `readLocalCart/writeLocalCart/addLocalItem/updateLocalItemQuantity/removeLocalItem`, `addToCart(productId, quantity)`, `updateCartItemQuantity(itemId, quantity)`, `removeCartItem(itemId)`, `mergeLocalCartIntoAccount(items)`, `getCart()` — all `'use server'` except the pure `local-cart.ts` helpers. Consumed by the cart page (Task 11), checkout (Task 12), and `<CartSync>` (Task 11).

- [ ] **Step 1: Write the failing test for cart totals**

`src/lib/cart/totals.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { calculateCartTotals } from './totals'

describe('calculateCartTotals', () => {
  it('returns zeros for an empty cart', () => {
    expect(calculateCartTotals([])).toEqual({ subtotalCents: 0, taxCents: 0, totalCents: 0 })
  })

  it('sums price times quantity across lines', () => {
    const totals = calculateCartTotals([
      { priceCents: 4200, quantity: 2 },
      { priceCents: 3200, quantity: 1 },
    ])
    expect(totals.subtotalCents).toBe(11600)
  })

  it('applies 13% tax, rounded to the nearest cent', () => {
    const totals = calculateCartTotals([{ priceCents: 100, quantity: 1 }])
    expect(totals.taxCents).toBe(13)
    expect(totals.totalCents).toBe(113)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/cart/totals.test.ts`
Expected: FAIL — `Cannot find module './totals'`.

- [ ] **Step 3: Implement `src/lib/cart/totals.ts`**

```ts
export const TAX_RATE = 0.13

export type CartLine = { priceCents: number; quantity: number }

export type CartTotals = {
  subtotalCents: number
  taxCents: number
  totalCents: number
}

export function calculateCartTotals(items: CartLine[]): CartTotals {
  const subtotalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0)
  const taxCents = Math.round(subtotalCents * TAX_RATE)
  return { subtotalCents, taxCents, totalCents: subtotalCents + taxCents }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/cart/totals.test.ts`
Expected: PASS — 3 tests.

- [ ] **Step 5: Write the failing test for the guest cart**

`src/lib/cart/local-cart.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { addLocalItem, updateLocalItemQuantity, removeLocalItem } from './local-cart'

describe('addLocalItem', () => {
  it('adds a new product', () => {
    expect(addLocalItem([], 'p1', 2)).toEqual([{ productId: 'p1', quantity: 2 }])
  })

  it('increments quantity when the product is already in the cart', () => {
    const items = [{ productId: 'p1', quantity: 1 }]
    expect(addLocalItem(items, 'p1', 2)).toEqual([{ productId: 'p1', quantity: 3 }])
  })
})

describe('updateLocalItemQuantity', () => {
  it('sets the quantity for an existing item', () => {
    const items = [{ productId: 'p1', quantity: 1 }]
    expect(updateLocalItemQuantity(items, 'p1', 5)).toEqual([{ productId: 'p1', quantity: 5 }])
  })

  it('removes the item when quantity drops to zero or below', () => {
    const items = [{ productId: 'p1', quantity: 1 }]
    expect(updateLocalItemQuantity(items, 'p1', 0)).toEqual([])
  })
})

describe('removeLocalItem', () => {
  it('removes only the matching product', () => {
    const items = [
      { productId: 'p1', quantity: 1 },
      { productId: 'p2', quantity: 3 },
    ]
    expect(removeLocalItem(items, 'p1')).toEqual([{ productId: 'p2', quantity: 3 }])
  })
})
```

- [ ] **Step 6: Run test to verify it fails**

Run: `npx vitest run src/lib/cart/local-cart.test.ts`
Expected: FAIL — `Cannot find module './local-cart'`.

- [ ] **Step 7: Implement `src/lib/cart/local-cart.ts`**

```ts
export type LocalCartItem = { productId: string; quantity: number }

const STORAGE_KEY = 'wren-oak:guest-cart'
export const CART_UPDATED_EVENT = 'wren-oak:cart-updated'

export function addLocalItem(
  items: LocalCartItem[],
  productId: string,
  quantity: number
): LocalCartItem[] {
  const existing = items.find((item) => item.productId === productId)
  if (existing) {
    return items.map((item) =>
      item.productId === productId ? { ...item, quantity: item.quantity + quantity } : item
    )
  }
  return [...items, { productId, quantity }]
}

export function updateLocalItemQuantity(
  items: LocalCartItem[],
  productId: string,
  quantity: number
): LocalCartItem[] {
  if (quantity <= 0) return removeLocalItem(items, productId)
  return items.map((item) => (item.productId === productId ? { ...item, quantity } : item))
}

export function removeLocalItem(items: LocalCartItem[], productId: string): LocalCartItem[] {
  return items.filter((item) => item.productId !== productId)
}

export function readLocalCart(): LocalCartItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as LocalCartItem[]) : []
  } catch {
    return []
  }
}

export function writeLocalCart(items: LocalCartItem[]): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT))
}

export function clearLocalCart(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT))
}
```

- [ ] **Step 8: Run test to verify it passes**

Run: `npx vitest run src/lib/cart/local-cart.test.ts`
Expected: PASS — 5 tests.

- [ ] **Step 9: Write the cart server actions**

`src/lib/cart/actions.ts`:

```ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

async function requireUserId() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  return { supabase, userId: user.id }
}

export async function addToCart(productId: string, quantity: number): Promise<void> {
  const { supabase, userId } = await requireUserId()
  const { data: existing, error: selectError } = await supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('user_id', userId)
    .eq('product_id', productId)
    .maybeSingle()
  if (selectError) throw selectError

  if (existing) {
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity: existing.quantity + quantity })
      .eq('id', existing.id)
    if (error) throw error
  } else {
    const { error } = await supabase
      .from('cart_items')
      .insert({ user_id: userId, product_id: productId, quantity })
    if (error) throw error
  }
  revalidatePath('/cart')
}

export async function updateCartItemQuantity(itemId: string, quantity: number): Promise<void> {
  const { supabase, userId } = await requireUserId()
  if (quantity <= 0) {
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', itemId)
      .eq('user_id', userId)
    if (error) throw error
  } else {
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('id', itemId)
      .eq('user_id', userId)
    if (error) throw error
  }
  revalidatePath('/cart')
}

export async function removeCartItem(itemId: string): Promise<void> {
  const { supabase, userId } = await requireUserId()
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', itemId)
    .eq('user_id', userId)
  if (error) throw error
  revalidatePath('/cart')
}

export async function mergeLocalCartIntoAccount(
  items: { productId: string; quantity: number }[]
): Promise<void> {
  if (items.length === 0) return
  const { supabase, userId } = await requireUserId()
  for (const item of items) {
    const { data: existing, error: selectError } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', userId)
      .eq('product_id', item.productId)
      .maybeSingle()
    if (selectError) throw selectError

    if (existing) {
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: existing.quantity + item.quantity })
        .eq('id', existing.id)
      if (error) throw error
    } else {
      const { error } = await supabase
        .from('cart_items')
        .insert({ user_id: userId, product_id: item.productId, quantity: item.quantity })
      if (error) throw error
    }
  }
  revalidatePath('/cart')
}

export type CartRow = {
  id: string
  quantity: number
  product: { id: string; slug: string; name: string; priceCents: number; imageUrl: string }
}

export async function getCart(): Promise<CartRow[]> {
  const { supabase, userId } = await requireUserId()
  const { data, error } = await supabase
    .from('cart_items')
    .select('id, quantity, products(id, slug, name, price_cents, image_url)')
    .eq('user_id', userId)
  if (error) throw error
  return (data ?? []).map((row: any) => ({
    id: row.id,
    quantity: row.quantity,
    product: {
      id: row.products.id,
      slug: row.products.slug,
      name: row.products.name,
      priceCents: row.products.price_cents,
      imageUrl: row.products.image_url,
    },
  }))
}
```

- [ ] **Step 10: Write the Add to Cart button**

`src/components/add-to-cart-button.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { addToCart } from '@/lib/cart/actions'
import { addLocalItem, readLocalCart, writeLocalCart } from '@/lib/cart/local-cart'
import type { Product } from '@/lib/data/products'

export function AddToCartButton({
  product,
  isAuthenticated,
}: {
  product: Product
  isAuthenticated: boolean
}) {
  const router = useRouter()
  const [quantity, setQuantity] = useState(1)
  const [status, setStatus] = useState<'idle' | 'added' | 'error'>('idle')

  async function handleAdd() {
    if (isAuthenticated) {
      try {
        await addToCart(product.id, quantity)
        router.refresh()
        setStatus('added')
      } catch {
        // The account-backed cart write failed (expired session, transient
        // Supabase error, etc.) — surface it instead of leaving the button
        // silently unresponsive.
        setStatus('error')
      }
    } else {
      try {
        writeLocalCart(addLocalItem(readLocalCart(), product.id, quantity))
        setStatus('added')
      } catch {
        // localStorage unavailable (private browsing, storage disabled, quota exceeded).
        setStatus('error')
      }
    }
  }

  return (
    <div className="flex items-center gap-4">
      <label className="flex items-center gap-2 text-sm">
        Qty
        <input
          type="number"
          min={1}
          max={product.stock}
          value={quantity}
          onChange={(event) => setQuantity(Number(event.target.value))}
          className="w-16 border border-line bg-card px-2 py-1"
        />
      </label>
      <button
        type="button"
        onClick={handleAdd}
        disabled={product.stock === 0}
        className="bg-ink px-6 py-3 text-sm uppercase tracking-wide text-ground disabled:opacity-50"
      >
        {status === 'added' ? 'Added ✓' : 'Add to cart'}
      </button>
      {status === 'error' ? (
        <span className="text-sm text-ink-soft">Couldn&apos;t add to cart — try again.</span>
      ) : null}
    </div>
  )
}
```

- [ ] **Step 11: Verify build and full test suite**

Run: `npm test && npm run build`
Expected: all tests PASS, build succeeds (this also completes Task 9, since `[category]/page.tsx` and `products/[slug]/page.tsx` needed `AddToCartButton`).

- [ ] **Step 12: Commit Tasks 9 and 10 together**

```bash
git add src/app/\[category\]/page.tsx src/app/products/\[slug\]/page.tsx src/lib/cart/totals.ts src/lib/cart/totals.test.ts src/lib/cart/local-cart.ts src/lib/cart/local-cart.test.ts src/lib/cart/actions.ts src/components/add-to-cart-button.tsx
git commit -m "Add category and product pages with guest/account-aware Add to Cart"
```

---

### Task 11: Cart page, header cart sync, merge-on-login

**Files:**
- Create: `src/app/cart/page.tsx`
- Create: `src/components/cart-sync.tsx`
- Modify: `src/app/layout.tsx` (mount `<CartSync>`)
- Modify: `src/lib/cart/actions.ts` (change `updateCartItemQuantity`/`removeCartItem` to take `FormData`, to match the `<form action={...bind(null, id)}>` pattern used here)

**Interfaces:**
- Consumes: `getCart`, `updateCartItemQuantity`, `removeCartItem`, `mergeLocalCartIntoAccount` (Task 10), `calculateCartTotals` (Task 10), `readLocalCart`, `clearLocalCart` (Task 10), `formatPrice` (Task 1).

- [ ] **Step 1: Write the cart page**

`src/app/cart/page.tsx`:

```tsx
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { getCart, updateCartItemQuantity, removeCartItem } from '@/lib/cart/actions'
import { calculateCartTotals } from '@/lib/cart/totals'
import { formatPrice } from '@/lib/format'

export default async function CartPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="mb-4 font-display text-4xl uppercase">Your cart</h1>
        <p className="text-ink-soft">
          Items you add while browsing are saved on this device.{' '}
          <Link href="/login?redirect=/cart" className="underline">
            Log in
          </Link>{' '}
          to sync them to your account and check out.
        </p>
      </main>
    )
  }

  const cart = await getCart()
  const totals = calculateCartTotals(
    cart.map((row) => ({ priceCents: row.product.priceCents, quantity: row.quantity }))
  )

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="mb-10 font-display text-4xl uppercase">Your cart</h1>
      {cart.length === 0 ? (
        <p className="text-ink-soft">
          Nothing here yet.{' '}
          <Link href="/" className="underline">
            Browse the catalog
          </Link>
          .
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          <ul className="flex flex-col gap-6">
            {cart.map((row) => (
              <li key={row.id} className="flex items-center gap-4 border-b border-line pb-6">
                <div className="relative h-24 w-20 flex-shrink-0">
                  <Image src={row.product.imageUrl} alt={row.product.name} fill className="object-cover" />
                </div>
                <div className="flex-1">
                  <p>{row.product.name}</p>
                  <form action={updateCartItemQuantity.bind(null, row.id)} className="mt-2 flex items-center gap-2 text-sm">
                    <label>
                      Qty
                      <input
                        type="number"
                        name="quantity"
                        min={0}
                        defaultValue={row.quantity}
                        className="ml-2 w-16 border border-line bg-card px-2 py-1"
                      />
                    </label>
                    <button type="submit" className="underline">
                      Update
                    </button>
                  </form>
                  <form action={removeCartItem.bind(null, row.id)}>
                    <button type="submit" className="mt-1 text-sm underline">
                      Remove
                    </button>
                  </form>
                </div>
                <p className="font-mono text-sm">{formatPrice(row.product.priceCents * row.quantity)}</p>
              </li>
            ))}
          </ul>
          <div className="flex flex-col items-end gap-1 font-mono text-sm">
            <p>Subtotal: {formatPrice(totals.subtotalCents)}</p>
            <p>Estimated tax (13%): {formatPrice(totals.taxCents)}</p>
            <p className="text-base">Total: {formatPrice(totals.totalCents)}</p>
          </div>
          <Link
            href="/checkout"
            className="ml-auto bg-ink px-7 py-3 text-sm uppercase tracking-wide text-ground"
          >
            Checkout →
          </Link>
        </div>
      )}
    </main>
  )
}
```

`updateCartItemQuantity` and `removeCartItem` currently take positional args (`itemId, quantity`) — `.bind(null, row.id)` pre-fills `itemId` so the form action only needs to supply `quantity` from `FormData`. Update their signatures in `src/lib/cart/actions.ts` (Task 10) to read `quantity` from `FormData` when bound this way:

- [ ] **Step 2: Adjust the two actions to accept FormData as their second argument**

In `src/lib/cart/actions.ts`, replace the two function signatures:

```ts
export async function updateCartItemQuantity(itemId: string, formData: FormData): Promise<void> {
  const quantity = Number(formData.get('quantity') ?? 0)
  const { supabase, userId } = await requireUserId()
  if (quantity <= 0) {
    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', itemId)
      .eq('user_id', userId)
    if (error) throw error
  } else {
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('id', itemId)
      .eq('user_id', userId)
    if (error) throw error
  }
  revalidatePath('/cart')
}

export async function removeCartItem(itemId: string, _formData: FormData): Promise<void> {
  const { supabase, userId } = await requireUserId()
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', itemId)
    .eq('user_id', userId)
  if (error) throw error
  revalidatePath('/cart')
}
```

Also update `src/components/add-to-cart-button.tsx`'s import — it doesn't call these two, so no change needed there.

- [ ] **Step 3: Write `<CartSync>` for merge-on-login**

`src/components/cart-sync.tsx`:

```tsx
'use client'

import { useEffect } from 'react'
import { mergeLocalCartIntoAccount } from '@/lib/cart/actions'
import { readLocalCart, clearLocalCart } from '@/lib/cart/local-cart'
import { createClient } from '@/lib/supabase/client'

export function CartSync() {
  useEffect(() => {
    const localItems = readLocalCart()
    if (localItems.length === 0) return

    try {
      const supabase = createClient()
      supabase.auth
        .getUser()
        .then(({ data: { user } }) => {
          if (!user) return
          return mergeLocalCartIntoAccount(localItems).then(() => clearLocalCart())
        })
        .catch(() => {
          // Merge failed (expired session, transient Supabase error, RLS
          // hiccup, etc.) — leave the local cart alone so the next mount
          // retries. CartSync mounts on every route via the root layout, so
          // this must never surface as an unhandled rejection / crash.
        })
    } catch {
      // createClient() throws synchronously if Supabase env vars are missing
      // (see src/lib/supabase/client.ts). Same reasoning as above: this runs
      // on every page for every visitor, so a misconfiguration here must not
      // break the app.
    }
  }, [])

  return null
}
```

Note: this mirrors the try/catch + `.catch()` pattern already established for `src/app/layout.tsx` and `src/middleware.ts` (Task 5) — `<CartSync>` mounts on every route via the root layout, so an unguarded `createClient()`/`getUser()` here is the same recurring bug class.

- [ ] **Step 4: Mount `<CartSync>` in the root layout**

In `src/app/layout.tsx`, import and render it once inside `<body>`:

```tsx
import { CartSync } from '@/components/cart-sync'
```

```tsx
      <body className="flex min-h-screen flex-col font-body">
        <CartSync />
        <SiteHeader isAuthenticated={Boolean(user)} cartCount={cartCount} />
```

- [ ] **Step 5: Verify build and full test suite**

Run: `npm test && npm run build`
Expected: all tests PASS, build succeeds.

- [ ] **Step 6: Commit**

```bash
git add src/app/cart/page.tsx src/lib/cart/actions.ts src/components/cart-sync.tsx src/app/layout.tsx
git commit -m "Add cart page and merge guest cart into account on login"
```

---

### Task 12: Checkout, order placement, order confirmation

> Note: `src/app/checkout/page.tsx`'s auth check below wraps `createClient()`/`getUser()` in try/catch, failing closed (treated as signed out → redirected to login) if Supabase is unreachable. An earlier draft left this unguarded — harmless in isolation (an unhandled throw here still keeps unauthenticated visitors out, just with a 500 instead of a clean redirect), but Task 14 found it also broke Playwright's E2E suite: the checkout-redirect scenario expects a clean redirect, not a crash. `redirect(...)` still stays outside the try/catch, same reasoning as every other guarded action in this plan.

**Files:**
- Create: `src/lib/orders/validate.ts`, `src/lib/orders/validate.test.ts`
- Create: `src/lib/orders/actions.ts`
- Create: `src/components/checkout-form.tsx`
- Create: `src/app/checkout/page.tsx`
- Create: `src/app/order-confirmation/[id]/page.tsx`

**Interfaces:**
- Consumes: `calculateCartTotals` (Task 10), `getCart`-equivalent query pattern, `formatPrice` (Task 1).
- Produces: `validateShippingForm(input)`, `placeOrder(formData)`.

- [ ] **Step 1: Write the failing test**

`src/lib/orders/validate.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { validateShippingForm } from './validate'

describe('validateShippingForm', () => {
  it('accepts a name and address', () => {
    expect(
      validateShippingForm({ shippingName: 'Alex Rivera', shippingAddress: '12 Main St' })
    ).toBeNull()
  })

  it('rejects a missing name', () => {
    expect(
      validateShippingForm({ shippingName: '  ', shippingAddress: '12 Main St' })
    ).toBe('Enter a shipping name.')
  })

  it('rejects a missing address', () => {
    expect(
      validateShippingForm({ shippingName: 'Alex Rivera', shippingAddress: '' })
    ).toBe('Enter a shipping address.')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/orders/validate.test.ts`
Expected: FAIL — `Cannot find module './validate'`.

- [ ] **Step 3: Implement `src/lib/orders/validate.ts`**

```ts
export function validateShippingForm(input: {
  shippingName: string
  shippingAddress: string
}): string | null {
  if (!input.shippingName.trim()) return 'Enter a shipping name.'
  if (!input.shippingAddress.trim()) return 'Enter a shipping address.'
  return null
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/orders/validate.test.ts`
Expected: PASS — 3 tests.

- [ ] **Step 5: Write the `placeOrder` server action**

`src/lib/orders/actions.ts`:

```ts
'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { calculateCartTotals } from '@/lib/cart/totals'
import { validateShippingForm } from '@/lib/orders/validate'

export type PlaceOrderState = { error?: string }

export async function placeOrder(
  _prevState: PlaceOrderState,
  formData: FormData
): Promise<PlaceOrderState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirect=/checkout')

  const shippingName = String(formData.get('shippingName') ?? '')
  const shippingAddress = String(formData.get('shippingAddress') ?? '')
  const validationError = validateShippingForm({ shippingName, shippingAddress })
  if (validationError) return { error: validationError }

  const { data: cartRows, error: cartError } = await supabase
    .from('cart_items')
    .select('quantity, products(id, price_cents)')
    .eq('user_id', user.id)
  if (cartError) throw cartError
  if (!cartRows || cartRows.length === 0) return { error: 'Your cart is empty.' }

  const lines = cartRows.map((row: any) => ({
    productId: row.products.id as string,
    priceCents: row.products.price_cents as number,
    quantity: row.quantity as number,
  }))
  const totals = calculateCartTotals(lines)

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      user_id: user.id,
      shipping_name: shippingName,
      shipping_address: shippingAddress,
      subtotal_cents: totals.subtotalCents,
      tax_cents: totals.taxCents,
      total_cents: totals.totalCents,
    })
    .select('id')
    .single()
  if (orderError) throw orderError

  const orderItems = lines.map((line) => ({
    order_id: order.id,
    product_id: line.productId,
    quantity: line.quantity,
    unit_price_cents: line.priceCents,
  }))
  const { error: itemsError } = await supabase.from('order_items').insert(orderItems)
  if (itemsError) throw itemsError

  // Order already succeeded — don't throw and don't block the redirect on a
  // cleanup failure, but don't silently ignore it either (a failed clear
  // means the next checkout could look like a duplicate).
  const { error: clearCartError } = await supabase.from('cart_items').delete().eq('user_id', user.id)
  if (clearCartError) {
    console.error('Failed to clear cart after order placement:', clearCartError)
  }

  redirect(`/order-confirmation/${order.id}`)
}
```

- [ ] **Step 6: Write the checkout form and its server-side auth gate**

The spec requires `/checkout` to redirect unauthenticated visitors server-side before rendering. Since the form itself needs `useActionState` (client-only), split it into a client form component plus a thin Server Component page that gates on auth and renders the form.

`src/components/checkout-form.tsx`:

```tsx
'use client'

import { useActionState } from 'react'
import { placeOrder, type PlaceOrderState } from '@/lib/orders/actions'

const initialState: PlaceOrderState = {}

export function CheckoutForm() {
  const [state, formAction, pending] = useActionState(placeOrder, initialState)

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Full name
        <input name="shippingName" required className="border border-line bg-card px-3 py-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Shipping address
        <textarea
          name="shippingAddress"
          required
          rows={3}
          className="border border-line bg-card px-3 py-2"
        />
      </label>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="bg-ink px-6 py-3 text-sm uppercase tracking-wide text-ground disabled:opacity-60"
      >
        {pending ? 'Placing order…' : 'Place order'}
      </button>
    </form>
  )
}
```

`src/app/checkout/page.tsx`:

```tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CheckoutForm } from '@/components/checkout-form'

export default async function CheckoutPage() {
  let user = null
  try {
    const supabase = await createClient()
    const {
      data: { user: fetchedUser },
    } = await supabase.auth.getUser()
    user = fetchedUser
  } catch {
    // Supabase isn't configured/reachable — fail closed: treat as signed out.
  }
  if (!user) redirect('/login?redirect=/checkout')

  return (
    <main className="mx-auto max-w-lg px-6 py-16">
      <h1 className="mb-8 font-display text-4xl uppercase">Checkout</h1>
      <CheckoutForm />
    </main>
  )
}
```

- [ ] **Step 7: Write the order confirmation page**

`src/app/order-confirmation/[id]/page.tsx`:

```tsx
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { formatPrice } from '@/lib/format'

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) notFound()

  const { data: order } = await supabase
    .from('orders')
    .select('id, shipping_name, shipping_address, subtotal_cents, tax_cents, total_cents, created_at')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!order) notFound()

  return (
    <main className="mx-auto max-w-lg px-6 py-16 text-center">
      <h1 className="mb-4 font-display text-4xl uppercase">Order placed</h1>
      <p className="text-ink-soft">Thanks, {order.shipping_name}. We're sending this to:</p>
      <p className="mt-2">{order.shipping_address}</p>
      <p className="mt-8 font-mono text-sm">Order #{order.id.slice(0, 8)}</p>
      <p className="font-mono text-lg">{formatPrice(order.total_cents)}</p>
    </main>
  )
}
```

- [ ] **Step 8: Verify build and full test suite**

Run: `npm test && npm run build`
Expected: all tests PASS, build succeeds.

- [ ] **Step 9: Commit**

```bash
git add src/lib/orders/validate.ts src/lib/orders/validate.test.ts src/lib/orders/actions.ts src/components/checkout-form.tsx src/app/checkout/page.tsx src/app/order-confirmation/\[id\]/page.tsx
git commit -m "Add checkout flow with auth gate and order confirmation"
```

---

### Task 13: About/Contact content rewrite, AI-copy lint test

**Files:**
- Create: `src/app/about/page.tsx`, `src/app/contact/page.tsx`
- Test: `src/content-lint.test.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces: nothing consumed by later tasks — this is a leaf/content task.

- [ ] **Step 1: Write the failing test**

`src/content-lint.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const BANNED_PHRASES = [
  'we sell not only',
  'unique, authentic',
  'quality products',
  'nice and easy',
  'happy hour and more',
  'as an ai',
]

function collectSourceFiles(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.endsWith('.test.ts') || entry.name.endsWith('.test.tsx')) {
      continue
    }
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      collectSourceFiles(fullPath, files)
    } else if (/\.(tsx?|md)$/.test(entry.name)) {
      files.push(fullPath)
    }
  }
  return files
}

describe('site copy', () => {
  it('contains none of the generic placeholder phrases from the old static site', () => {
    const files = collectSourceFiles(path.join(process.cwd(), 'src'))
    for (const file of files) {
      const content = readFileSync(file, 'utf-8').toLowerCase()
      for (const phrase of BANNED_PHRASES) {
        expect(content, `${file} should not contain "${phrase}"`).not.toContain(phrase)
      }
    }
  })
})
```

- [ ] **Step 2: Run test to verify it passes against the current codebase**

Run: `npx vitest run src/content-lint.test.ts`
Expected: PASS — nothing written so far uses the banned phrases. (This test guards the About/Contact copy about to be written, plus everything already committed.)

- [ ] **Step 3: Write `src/app/about/page.tsx`**

```tsx
export default function AboutPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="mb-6 font-display text-4xl uppercase">About Wren &amp; Oak</h1>
      <p className="mb-4 text-ink-soft">
        We started as a single storefront in North York carrying four things we couldn't find
        together anywhere else: clothes that hold up, furniture that isn't held together with
        staples, toys that don't need batteries, and the handful of things that make a daily
        commute less miserable.
      </p>
      <p className="mb-4 text-ink-soft">
        Every product on this site ships from that same shop. We don't drop-ship, we don't run a
        catalog we haven't touched, and we'd rather list forty things we've actually checked than
        four thousand things we haven't.
      </p>
      <p className="text-ink-soft">
        Free shipping, no minimum, on everything — because the checkout math shouldn't be part of
        deciding whether you want something.
      </p>
    </main>
  )
}
```

- [ ] **Step 4: Write `src/app/contact/page.tsx`**

```tsx
export default function ContactPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="mb-6 font-display text-4xl uppercase">Contact</h1>
      <div className="flex flex-col gap-6 text-ink-soft">
        <div>
          <h5 className="mb-1 font-mono text-xs uppercase tracking-wide">Visit</h5>
          <p>265 Yorkland Blvd #400, North York, ON M2J 1S5</p>
        </div>
        <div>
          <h5 className="mb-1 font-mono text-xs uppercase tracking-wide">Call</h5>
          <p>123-456-7890</p>
        </div>
        <div>
          <h5 className="mb-1 font-mono text-xs uppercase tracking-wide">Hours</h5>
          <p>Monday to Sunday, 9:00 am to 11:00 pm</p>
        </div>
      </div>
    </main>
  )
}
```

- [ ] **Step 5: Run the lint test again to confirm the new pages still pass**

Run: `npx vitest run src/content-lint.test.ts`
Expected: PASS.

- [ ] **Step 6: Verify full build**

Run: `npm test && npm run build`
Expected: all tests PASS, build succeeds.

- [ ] **Step 7: Commit**

```bash
git add src/app/about/page.tsx src/app/contact/page.tsx src/content-lint.test.ts
git commit -m "Rewrite About/Contact copy and add a lint test against generic placeholder phrasing"
```

---

### Task 14: Playwright E2E suite

**Files:**
- Create: `playwright.config.ts`
- Create: `e2e/catalog-and-checkout.spec.ts`
- Create: `e2e/oauth-login.spec.ts`

**Interfaces:**
- Consumes: the whole app built in Tasks 1-13. Requires `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` to be set and the seed SQL to have been run against a real Supabase project — these are two of the three manual prerequisites called out in Task 15's README (the third, Google Cloud OAuth credentials, isn't needed to run this suite since `oauth-login.spec.ts` mocks both providers). Without the Supabase prerequisites, `catalog-and-checkout.spec.ts` fails at the "browse catalog" step with a Supabase fetch error; `oauth-login.spec.ts` doesn't need real Meta or Google credentials since it mocks the OAuth redirect.

- [ ] **Step 1: Write `playwright.config.ts`**

Note: `webServer.url` is Playwright's *startup health check* — it polls that URL until it gets a 2xx before running any test. It's pointed at `/about` rather than `/` because `/` calls `getFeaturedProducts()` (Supabase), which 500s until a real Supabase project exists — that would block Playwright from ever starting, failing every test (including the OAuth-mocked ones that don't need a database at all), not just the ones that genuinely need real catalog data. `/about` is a static page with no Supabase dependency, so it's a reliable "the server is up" signal. `use.baseURL` is unrelated to this and still points at the plain origin, so `page.goto('/')` and friends in the specs below work exactly as written.

Also note `webServer.env`: scenarios 5/6 mock the network hop to Supabase's OAuth `authorize` endpoint, but `signInWithFacebook`/`signInWithGoogle` (Task 6) only get far enough to *construct* that URL if `createClient()` doesn't throw first — which it does when `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` are genuinely empty (this repo's state before Task 15). The values below don't need to be real or reachable — Playwright's route mocks intercept the navigation before any real network request goes out — they just need to be non-empty so the client construction succeeds and a `data.url` gets built for the mock to catch.

```ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: 0,
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000/about',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'e2e-placeholder-anon-key',
    },
  },
  use: {
    baseURL: 'http://localhost:3000',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
```

Run: `npx playwright install --with-deps chromium`
Expected: Chromium downloads successfully.

- [ ] **Step 2: Write `e2e/catalog-and-checkout.spec.ts`** (spec scenarios 1-4)

```ts
import { test, expect } from '@playwright/test'

test.describe('browsing and checkout', () => {
  test('scenario 1: the full catalog is browsable without logging in', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Clothing' }).first().click()
    await expect(page.getByRole('heading', { name: 'Clothing' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Merino Rib Cardigan/i })).toBeVisible()
  })

  test('scenario 2: checkout redirects to login when signed out', async ({ page }) => {
    await page.goto('/checkout')
    // Next.js's redirect('/login?redirect=/checkout') doesn't percent-encode
    // the embedded "/" (a literal "/" is valid inside a URL's query per RFC
    // 3986) — assert the literal path, not a %2F-encoded one, or this never
    // matches a real browser URL.
    await expect(page).toHaveURL(/\/login\?redirect=\/checkout/)
  })

  test('scenarios 3 and 4: sign up, add to cart, check out, see confirmation', async ({ page }) => {
    const email = `wren-oak-test-${Date.now()}@example.com`

    await page.goto('/clothing')
    await page.getByRole('link', { name: /Merino Rib Cardigan/i }).click()
    await page.getByRole('button', { name: 'Add to cart' }).click()
    await expect(page.getByRole('button', { name: /Added/i })).toBeVisible()

    await page.goto('/signup?redirect=/checkout')
    await page.getByLabel('Name').fill('Playwright Tester')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('correct-horse-battery')
    await page.getByRole('button', { name: 'Create account' }).click()

    await expect(page).toHaveURL('/checkout')
    await page.getByLabel('Full name').fill('Playwright Tester')
    await page.getByLabel('Shipping address').fill('1 Test Way, Toronto, ON')
    await page.getByRole('button', { name: 'Place order' }).click()

    await expect(page).toHaveURL(/\/order-confirmation\//)
    await expect(page.getByRole('heading', { name: 'Order placed' })).toBeVisible()
  })
})
```

- [ ] **Step 3: Write `e2e/oauth-login.spec.ts`** (spec scenarios 5-6, both OAuth providers mocked)

```ts
import { test, expect } from '@playwright/test'

function mockOAuthRedirect(page: import('@playwright/test').Page) {
  // Intercept only the first hop — the browser navigating to Supabase's
  // /auth/v1/authorize — and short-circuit straight to the final destination.
  // An earlier version chained a second mock for our own /auth/callback route
  // (simulating what Supabase would normally send back), but Playwright does
  // not reliably re-run route matching against a second registered route for
  // the second hop of a redirect chain started by route.fulfill() — confirmed
  // empirically: the real /auth/callback handler ran instead, which then hit
  // the placeholder Supabase host and failed slowly. These two scenarios only
  // need to prove the button click actually kicks off the OAuth handoff
  // (reaches Supabase's authorize endpoint); they don't need to exercise our
  // own callback route, which would require a real Supabase project anyway.
  // The intercepted request's URL is on the placeholder Supabase host
  // (http://127.0.0.1:54321/...), so the Location header must be an
  // ABSOLUTE url back to the app — a relative "/" would resolve against
  // that placeholder host instead and fail to connect.
  return page.route('**/auth/v1/authorize**', async (route) => {
    await route.fulfill({
      status: 302,
      headers: { location: 'http://localhost:3000/' },
    })
  })
}

test('scenario 5: Facebook login button starts the OAuth handoff', async ({ page }) => {
  await mockOAuthRedirect(page)
  await page.goto('/login')
  await page.getByRole('button', { name: 'Continue with Facebook' }).click()
  await expect(page).toHaveURL('/')
})

test('scenario 6: Google login button starts the OAuth handoff', async ({ page }) => {
  await mockOAuthRedirect(page)
  await page.goto('/login')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await expect(page).toHaveURL('/')
})
```

- [ ] **Step 4: Run the suite**

Run: `npm run test:e2e`
Expected, even before a real Supabase project exists: the checkout-redirect test (scenario 2) and both OAuth-mocked tests (scenarios 5, 6) PASS — none of them touch real catalog data. The catalog/checkout journey tests (scenarios 1, 3/4) FAIL with a Supabase connection error; that's expected, not a bug in the suite, until a real Supabase project has run `supabase/migrations/0001_init.sql` and `supabase/seed/products.sql`. Document that prerequisite prominently in the README (Task 15). If scenario 2, 5, or 6 fails, that IS a real bug — investigate rather than assuming it's the "no database yet" case.

- [ ] **Step 5: Commit**

```bash
git add playwright.config.ts e2e/catalog-and-checkout.spec.ts e2e/oauth-login.spec.ts
git commit -m "Add Playwright E2E suite covering the 6 spec scenarios"
```

---

### Task 15: Remove the legacy static site, rewrite the README

**Files:**
- Delete: `myStore/` (all contents)
- Modify: `README.md`

**Interfaces:**
- Consumes: nothing — this is the final task.

- [ ] **Step 1: Verify nothing in the new app references the old site**

Run: `grep -rl "myStore" src public 2>/dev/null || echo "no references"`
Expected: `no references`.

- [ ] **Step 2: Remove the legacy static site**

```bash
git rm -r myStore
```

- [ ] **Step 3: Rewrite `README.md`**

```markdown
# Wren & Oak

A full-stack boutique — clothing, furniture, toys, and automotive — built with
Next.js and Supabase. Real email/password, Facebook, and Google login, a
database-backed catalog and cart, and a checkout flow that ends at an order
confirmation (no real payment processor).

## Stack

- **Framework:** Next.js (App Router), TypeScript, React Server Components
- **Styling:** Tailwind CSS
- **Data & Auth:** Supabase (Postgres + Auth), Row Level Security
- **Tests:** Vitest (unit) + Playwright (E2E)
- **Deploy:** Vercel (free tier) + Supabase (free tier)

## Local setup

### 1. Install dependencies

    npm install

### 2. Create a free Supabase project

Go to [supabase.com](https://supabase.com), sign in, and create a new project
(free tier). Once it's ready:

1. In the SQL editor, run `supabase/migrations/0001_init.sql`, then
   `supabase/seed/products.sql`.
2. In **Project Settings → API**, copy the Project URL and the `anon` public
   key, and the `service_role` key.
3. Copy `.env.local.example` to `.env.local` and fill in:

       NEXT_PUBLIC_SUPABASE_URL=<Project URL>
       NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon public key>
       SUPABASE_SERVICE_ROLE_KEY=<service_role key>
       NEXT_PUBLIC_SITE_URL=http://localhost:3000

### 3. Enable Facebook login (optional, but required for the "Continue with
   Facebook" button to work)

1. Go to [developers.facebook.com](https://developers.facebook.com), create an
   app, and add the **Facebook Login** product.
2. Under Facebook Login → Settings, add this OAuth redirect URI (replace
   `<project-ref>` with your Supabase project ref, visible in its dashboard
   URL):

       https://<project-ref>.supabase.co/auth/v1/callback

3. Copy the App ID and App Secret.
4. In the Supabase dashboard, go to **Authentication → Providers → Facebook**,
   enable it, and paste in the App ID and App Secret.

Until this is configured, email/password login works normally and the
Facebook button shows a "Facebook login is not configured yet" message
instead of erroring.

### 4. Enable Google login (optional, but required for the "Continue with
   Google" button to work)

1. Go to [console.cloud.google.com](https://console.cloud.google.com), create
   a project (or reuse one), then go to **APIs & Services → OAuth consent
   screen** and fill in the minimum required fields (app name, support
   email) — External user type is fine for this.
2. Go to **APIs & Services → Credentials → Create Credentials → OAuth client
   ID**, application type **Web application**.
3. Under **Authorized redirect URIs**, add (replace `<project-ref>` with your
   Supabase project ref):

       https://<project-ref>.supabase.co/auth/v1/callback

4. Copy the Client ID and Client Secret.
5. In the Supabase dashboard, go to **Authentication → Providers → Google**,
   enable it, and paste in the Client ID and Client Secret.

Until this is configured, the Google button shows a "Google login is not
configured yet" message instead of erroring.

### 5. Run it

    npm run dev

Visit http://localhost:3000.

## Testing

    npm test          # Vitest unit tests
    npm run test:e2e  # Playwright E2E — needs a configured Supabase project (step 2)

## Project structure

- `src/app` — routes (App Router)
- `src/components` — shared UI
- `src/lib` — data access, auth, cart, and order logic (framework-agnostic
  where possible, so it's unit-testable without a browser or a live database)
- `src/data/seed-products.ts` — the catalog's source of truth; regenerate the
  SQL seed with `npm run seed:sql` after editing it
- `supabase/migrations` — schema
- `supabase/seed` — generated product data (`npm run seed:sql`)
- `e2e` — Playwright specs

## Out of scope

No real payment processor, no admin panel (products are seeded via SQL), no
multi-language support, no wishlist/reviews/search.
```

- [ ] **Step 4: Verify build and full test suite one last time**

Run: `npm test && npm run build`
Expected: all tests PASS, build succeeds.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "Remove legacy static site, rewrite README for the Next.js + Supabase stack"
```

---

## Self-Review Notes

- **Spec coverage:** Stack (Task 1-2, 5), data model + RLS (Task 3), auth email+Facebook+Google (Task 6), catalog+cart+checkout with no payment (Tasks 7-12), branding/copy/photos (Tasks 4, 8, 13), Vitest scope — cart totals/quantity/removal, login/signup validation (Tasks 6, 10) — all covered; Playwright's 6 scenarios (Task 14) map 1:1 to the spec's list. README (Task 15) covers all three manual external-account steps (Supabase, Meta, Google Cloud). Out-of-scope items (payment, admin panel, i18n, wishlist/reviews/search) are never implemented anywhere above.
- **Placeholder scan:** no TBDs; every step ships real code. The one deliberate exception is Task 9, which is left uncommitted until Task 10 supplies `AddToCartButton` — called out explicitly rather than silently broken.
- **Type consistency:** `Product` (Task 7) is used with the same shape by `ProductCard`, `AddToCartButton`, and the product/category pages. `CartLine` (Task 10) matches what `checkout`'s `placeOrder` (Task 12) builds from `cart_items`. `LocalCartItem` (Task 10) matches what `mergeLocalCartIntoAccount` (Task 10) and `CartSync` (Task 11) pass around.

## Post-Implementation Fixes

Found by a final whole-branch review after all 15 tasks were individually implemented and reviewed — each fixed and committed separately from the task that introduced the gap, since none were caught by that task's own (correctly scoped) review:

1. **Open redirect in `getRedirectTarget`** (`src/lib/auth/redirect.ts`, originally Task 5) — the prefix-based guard missed inputs a real browser's URL parser resolves to an external origin (`/\evil.example.com`, and values containing a tab/newline that get stripped before parsing). Fixed by parsing against a fixed internal base and comparing origins instead of hand-rolled prefix checks.
2. **`placeOrder`'s cart-clear didn't check its Supabase error** (`src/lib/orders/actions.ts`, originally Task 12) — the one mutating call in the function that wasn't checked, unlike its siblings. Now logs (doesn't throw — the order already succeeded) instead of silently ignoring a failure.
3. **`/cart` crashed instead of failing closed** (`src/app/cart/page.tsx`, originally Task 11) — same unguarded-Supabase-call bug class as the root layout/middleware/checkout, just missed because `/cart`'s guest branch is pure static JSX and doesn't obviously need the same hardening at a glance.
4. **New `/account` page** (`src/app/account/page.tsx`) — the header linked to `/account` since Task 2, but the route never existed, and the fully-implemented `signOut()` action (Task 6) was never called from anywhere. Added an auth-gated account page with a sign-out form.
5. **Guest cart count never updated in the header** (`src/components/site-header.tsx`, originally Task 11) — `CART_UPDATED_EVENT` (Task 10) was dispatched but nothing listened for it; a guest's header always showed "Cart · 0". Wired a `useEffect` that reads `localStorage` and listens for the event when signed out.

A sixth finding — `mergeLocalCartIntoAccount`'s partial-merge behavior (a failure partway through could re-merge already-synced items on retry) — was already tracked as a known follow-up before the final review (see the spawned-task note in the progress ledger) and fixed separately.

7. **No unit tests for `placeOrder`**, so the checkout money path had zero coverage that runs without a live Supabase project. Fixed with `src/lib/orders/actions.test.ts`: a hand-rolled chainable/thenable Supabase mock exercising the real call sequence (cart read → order insert → order_items insert → cart clear), covering unauthenticated redirect, validation failure, empty cart, cart-read failure, a full successful order (asserting the actual totals math and order/order_items payloads), and the cart-clear-fails-but-still-redirects path.
