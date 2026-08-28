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
