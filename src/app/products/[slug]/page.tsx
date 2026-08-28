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
