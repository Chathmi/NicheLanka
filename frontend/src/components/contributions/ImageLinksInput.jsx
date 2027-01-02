import { useState } from 'react'
import ContributionIcon from './ContributionIcons'
import { resolveAssetUrl } from '../../lib/assetUrl'
import { uploadImage } from '../../services/uploadApi'

const MAX_IMAGES = 8

export default function ImageLinksInput({ images = [], onChange, error }) {
  const [uploading, setUploading] = useState(false)
  const [localError, setLocalError] = useState('')

  const handleFiles = async (event) => {
    const files = [...event.target.files].slice(0, MAX_IMAGES - images.length)
    event.target.value = ''
    setLocalError('')
    setUploading(true)
    const added = []
    try {
      for (const file of files) added.push({ url: await uploadImage(file), caption: '' })
    } catch (err) {
      setLocalError(err.message)
    } finally {
      // keep the ones that did upload
      if (added.length) onChange([...images, ...added])
      setUploading(false)
    }
  }

  const handleRemove = (index) => {
    onChange(images.filter((_, idx) => idx !== index))
  }

  const handleCaptionChange = (index, caption) => {
    onChange(images.map((item, idx) => (idx === index ? { ...item, caption } : item)))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor="image-file-input" className="text-sm font-semibold text-charcoal dark:text-white">
          Destination photos (optional)
        </label>
        <span className="text-xs font-medium text-charcoal/50 dark:text-white/50">
          {images.length}/{MAX_IMAGES} added
        </span>
      </div>

      <input
        id="image-file-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={uploading || images.length >= MAX_IMAGES}
        onChange={handleFiles}
        className="block w-full rounded-xl border border-charcoal/15 bg-white px-3.5 py-2.5 text-sm text-charcoal dark:border-white/15 dark:bg-slate-900 dark:text-white"
      />
      {uploading && <p className="text-xs">Uploading…</p>}

      {(localError || error) && (
        <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
          <ContributionIcon name="alert" className="size-4 shrink-0" />
          {localError || error}
        </p>
      )}

      {images.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {images.map((image, idx) => (
            <li
              key={`${image.url}-${idx}`}
              className="flex items-start gap-3 rounded-2xl border border-charcoal/10 bg-slate-50 p-3 dark:border-white/10 dark:bg-slate-800/60"
            >
              <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-charcoal/10">
                <img
                  src={resolveAssetUrl(image.url)}
                  alt={image.caption || `Preview ${idx + 1}`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <input
                  type="text"
                  value={image.caption || ''}
                  onChange={(e) => handleCaptionChange(idx, e.target.value)}
                  placeholder="Add a caption..."
                  maxLength={160}
                  aria-label={`Caption for photo ${idx + 1}`}
                  className="w-full rounded-lg border border-charcoal/10 bg-white px-2.5 py-1 text-xs text-charcoal outline-none focus:border-emerald dark:border-white/10 dark:bg-slate-900 dark:text-white"
                />
                              </div>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove photo ${idx + 1}`}
                className="rounded-lg p-1.5 text-charcoal/45 transition hover:bg-rose-50 hover:text-rose-600 dark:text-white/45 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
              >
                <ContributionIcon name="trash" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-charcoal/15 bg-slate-50/70 px-4 py-4 text-xs text-charcoal/55 dark:border-white/15 dark:bg-slate-900/40 dark:text-white/50">
          <ContributionIcon name="image" className="size-5 shrink-0 text-charcoal/35 dark:text-white/35" />
          <span>Upload JPG, PNG or WebP photos, up to 5 MB each.</span>
        </div>
      )}
    </div>
  )
}
