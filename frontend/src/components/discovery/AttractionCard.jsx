import { resolveAssetUrl } from '../../lib/assetUrl'
import Icon from './Icon'

// `saved`, `onSave` and `onOpen` are optional so the favorites and details modules can plug in later.
export default function AttractionCard({ attraction, saved = false, onSave, onOpen }) {
  const { name, description, town, district, category, featured, averageRating, images = [] } = attraction
  const image = images[0]?.url

  return (
    <article className="group overflow-hidden rounded-3xl border border-charcoal/10 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-slate-900">
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-forest to-emerald">
        {onOpen && (
          <button className="absolute inset-0 z-10" type="button" onClick={onOpen} aria-label={`View details for ${name}`} />
        )}
        {image ? (
          <img
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            src={resolveAssetUrl(image)}
            alt=""
            loading="lazy"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-white/30" aria-hidden="true">
            <Icon name="compass" className="size-16" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/75 via-transparent to-transparent" />
        <div className="absolute left-4 top-4 z-20 flex gap-2">
          <span className="rounded-full bg-charcoal/75 px-3 py-1.5 text-xs font-bold text-emerald-200 backdrop-blur-md">
            {category}
          </span>
          {featured && (
            <span className="flex items-center gap-1 rounded-full bg-sand px-3 py-1.5 text-xs font-bold text-charcoal">
              <Icon name="star" className="size-3.5" filled /> Featured
            </span>
          )}
        </div>
        {onSave && (
          <button
            className={`absolute right-4 top-4 z-30 grid size-10 place-items-center rounded-full backdrop-blur-md transition-colors ${saved ? 'bg-rose-500 text-white' : 'bg-charcoal/65 text-white hover:bg-rose-500'}`}
            type="button"
            onClick={onSave}
            aria-label={`${saved ? 'Remove' : 'Save'} ${name}`}
            aria-pressed={saved}
          >
            <Icon name="heart" className="size-5" filled={saved} />
          </button>
        )}
        <p className="absolute bottom-4 left-4 right-4 flex items-center gap-1.5 text-xs font-semibold text-white/90">
          <Icon name="map" className="size-4 text-rose-300" />
          {town}, {district}
        </p>
      </div>
      <div className="p-6">
        <h3 className="font-display text-xl font-bold transition-colors group-hover:text-emerald">{name}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-charcoal/60 dark:text-white/55">{description}</p>
        <div className="mt-5 flex items-center justify-between border-t border-charcoal/10 pt-4 dark:border-white/10">
          <span className="flex items-center gap-1.5 text-sm font-bold text-gold">
            {averageRating > 0 ? (
              <>
                <Icon name="star" className="size-4" filled /> {averageRating.toFixed(1)}
              </>
            ) : (
              <span className="font-medium text-charcoal/40 dark:text-white/40">No ratings yet</span>
            )}
          </span>
          {onOpen && (
            <button className="text-sm font-bold text-emerald hover:text-emerald-dark" type="button" onClick={onOpen}>
              View guide
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
