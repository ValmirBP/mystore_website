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
