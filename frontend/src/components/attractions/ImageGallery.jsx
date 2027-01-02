import { useState } from 'react'
import { resolveAssetUrl } from '../../lib/assetUrl'

// Big image + clickable thumbnails. images = [{ url, caption }]
export default function ImageGallery({ images = [], name }) {
  const [index, setIndex] = useState(0)

  if (images.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl bg-lagoon font-display text-7xl font-extrabold text-white/80 md:h-96">
        {name.charAt(0)}
      </div>
    )
  }

  const current = images[index]
  return (
    <figure>
      <img
        src={resolveAssetUrl(current.url)}
        alt={current.caption || name}
        className="h-72 w-full rounded-xl object-cover md:h-96"
      />
      {current.caption && <figcaption className="mt-2 text-sm text-ink/70">{current.caption}</figcaption>}

      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={img.url + i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === index}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg ring-2 ${
                i === index ? 'ring-turmeric' : 'ring-transparent'
              }`}
            >
              <img src={resolveAssetUrl(img.url)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </figure>
  )
}
