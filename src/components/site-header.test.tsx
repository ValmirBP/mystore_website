import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SiteHeader } from './site-header'

describe('SiteHeader', () => {
  afterEach(() => {
    window.localStorage.clear()
  })

  it('lists all four departments', () => {
    render(<SiteHeader isAuthenticated={false} cartCount={0} />)
    ;['Clothing', 'Furniture', 'Toys', 'Automotive'].forEach((label) => {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0)
    })
    expect(screen.getByRole('navigation', { name: /departments/i })).not.toHaveAttribute('aria-hidden', 'true')
  })

  it('shows Log in when signed out and Account when signed in', () => {
    const { rerender } = render(<SiteHeader isAuthenticated={false} cartCount={0} />)
    expect(screen.getAllByText('Log in').length).toBeGreaterThan(0)

    rerender(<SiteHeader isAuthenticated={true} cartCount={0} />)
    expect(screen.getAllByText('Account').length).toBeGreaterThan(0)
  })

  it('shows the account-based cart count when signed in', () => {
    render(<SiteHeader isAuthenticated={true} cartCount={2} />)
    expect(screen.getAllByText(/Cart · 2/).length).toBeGreaterThan(0)
  })

  it('shows the guest cart count from localStorage and opens the mobile menu', () => {
    window.localStorage.setItem(
      'wren-oak:guest-cart',
      JSON.stringify([{ productId: 'p1', quantity: 2 }])
    )
    render(<SiteHeader isAuthenticated={false} cartCount={0} />)
    expect(screen.getAllByText(/Cart · 2/).length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: /menu/i }))
    expect(document.getElementById('mobile-menu')).toBeInTheDocument()
  })
})
