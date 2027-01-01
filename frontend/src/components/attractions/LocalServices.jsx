const LABELS = { guide: 'Local guide', homestay: 'Homestay', activity: 'Activity', other: 'Service' }

// Shows guides / homestays / activities linked to an attraction. Information only, no booking.
export default function LocalServices({ services = [] }) {
  if (services.length === 0) return null
  return (
    <section aria-labelledby="services-heading">
      <h2 id="services-heading" className="font-display text-2xl font-bold">
        Local guides and stays
      </h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {services.map((s) => (
          <li key={s._id || s.name} className="rounded-xl bg-white p-4 ring-1 ring-line">
            <p className="text-sm font-medium text-lagoon-dark">{LABELS[s.type] || LABELS.other}</p>
            <h3 className="font-display text-lg font-bold">{s.name}</h3>
            {s.description && <p className="mt-1 text-sm text-ink/80">{s.description}</p>}
            {s.address && <p className="mt-2 text-sm">{s.address}</p>}
            {s.contactInfo && <p className="text-sm font-medium">{s.contactInfo}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}
