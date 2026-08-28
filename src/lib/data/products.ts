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
  categories: { slug: string } | { slug: string }[]
}

function mapProductRow(row: ProductRow): Product {
  const categorySlug = Array.isArray(row.categories) ? row.categories[0].slug : row.categories.slug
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
    categorySlug,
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
    // The home page already degrades gracefully (see src/app/page.tsx) when this
    // query fails, but postgrest-js retries idempotent GETs up to 3x with
    // exponential backoff (1s+2s+4s ≈ 7s) by default. That backoff would still
    // make the home page hang for ~7s whenever Supabase is unreachable, so it's
    // disabled here — an unreachable host should fail fast, not slow-fail.
    .retry(false)
  if (error) throw error
  return (data ?? []).map(mapProductRow)
}
