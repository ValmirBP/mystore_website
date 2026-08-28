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
