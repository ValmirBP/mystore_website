export default function ContactPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="mb-6 font-display text-4xl uppercase">Contact</h1>
      <div className="flex flex-col gap-6 text-ink-soft">
        <div>
          <h5 className="mb-1 font-mono text-xs uppercase tracking-wide">Visit</h5>
          <p>265 Yorkland Blvd #400, North York, ON M2J 1S5</p>
        </div>
        <div>
          <h5 className="mb-1 font-mono text-xs uppercase tracking-wide">Call</h5>
          <p>123-456-7890</p>
        </div>
        <div>
          <h5 className="mb-1 font-mono text-xs uppercase tracking-wide">Hours</h5>
          <p>Monday to Sunday, 9:00 am to 11:00 pm</p>
        </div>
      </div>
    </main>
  )
}
