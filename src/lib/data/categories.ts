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
