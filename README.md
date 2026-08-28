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
    npm run test:e2e  # Playwright E2E — the catalog/checkout scenarios need a configured
                      # Supabase project (step 2); the redirect and OAuth-mocked scenarios
                      # pass without one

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
