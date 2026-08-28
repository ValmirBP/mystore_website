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
