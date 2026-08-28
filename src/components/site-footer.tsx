import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-14 text-sm sm:grid-cols-2 md:grid-cols-4">
        <div>
          <h5 className="mb-3 font-mono text-xs uppercase tracking-wide text-ink-soft">Our store</h5>
          <p>265 Yorkland Blvd #400</p>
          <p>North York, ON M2J 1S5</p>
        </div>
        <div>
          <h5 className="mb-3 font-mono text-xs uppercase tracking-wide text-ink-soft">Departments</h5>
          <ul className="flex flex-col gap-1">
            <li><Link href="/clothing">Clothing</Link></li>
            <li><Link href="/furniture">Furniture</Link></li>
            <li><Link href="/toys">Toys</Link></li>
            <li><Link href="/automotive">Automotive</Link></li>
          </ul>
        </div>
        <div>
          <h5 className="mb-3 font-mono text-xs uppercase tracking-wide text-ink-soft">Store</h5>
          <ul className="flex flex-col gap-1">
            <li><Link href="/about">About</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h5 className="mb-3 font-mono text-xs uppercase tracking-wide text-ink-soft">Follow</h5>
          <ul className="flex flex-col gap-1">
            <li><a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a></li>
            <li><a href="https://facebook.com" target="_blank" rel="noreferrer">Facebook</a></li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
