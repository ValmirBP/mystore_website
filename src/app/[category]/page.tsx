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
