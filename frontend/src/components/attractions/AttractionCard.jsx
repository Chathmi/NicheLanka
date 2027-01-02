import { Link } from 'react-router-dom'
import { resolveAssetUrl } from '../../lib/assetUrl'

// Reusable card. The discovery page (another member) can import this too.
// Props: attraction = one item from GET /api/attractions
export default function AttractionCard({ attraction }) {
  const { _id, name, town, category, description, images = [], activities = [], averageRating, ratingCount } =
    attraction
  const cover = images[0]

  return (
    <Link
      to={`/attractions/${_id}`}
      className="group flex flex-col overflow-hidden rounded-xl bg-white ring-1 ring-line transition hover:ring-lagoon"
    >
      {cover ? (
        <img src={resolveAssetUrl(cover.url)} alt={cover.caption || name} loading="lazy" className="h-44 w-full object-cover" />
      ) : (
        <div className="flex h-44 items-center justify-center bg-lagoon font-display text-5xl font-extrabold text-white/80">
          {name.charAt(0)}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between text-sm text-lagoon-dark">
          <span className="font-medium">{category}</span>
          {ratingCount > 0 && (
            <span aria-label={`Rated ${averageRating.toFixed(1)} out of 5`}>★ {averageRating.toFixed(1)}</span>
          )}
        </div>
        <h3 className="font-display text-xl font-bold leading-tight group-hover:text-lagoon">{name}</h3>
        <p className="text-sm text-ink/70">{town}, Galle</p>
        <p className="line-clamp-2 text-sm text-ink/80">{description}</p>
        {activities.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-1.5 pt-2">
            {activities.slice(0, 3).map((a) => (
              <li key={a} className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-medium">
                {a}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Link>
  )
}
