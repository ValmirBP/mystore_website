import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SiteHeader } from './site-header'

describe('SiteHeader', () => {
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

  it('shows the cart count and opens the mobile menu on toggle', () => {
    render(<SiteHeader isAuthenticated={false} cartCount={2} />)
    expect(screen.getAllByText(/Cart · 2/).length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: /menu/i }))
    expect(document.getElementById('mobile-menu')).toBeInTheDocument()
  })
})
