import { useState } from 'react'
import { resolveAssetUrl } from '../../lib/assetUrl'
import { uploadImage } from '../../services/uploadApi'

const CATEGORIES = ['Nature', 'Cultural', 'Historical', 'Coastal & Beach', 'Community Experience', 'Adventure', 'Food & Crafts', 'Wellness & Eco', 'Local Service']
const SERVICE_TYPES = [
  { value: 'guide', label: 'Local guide' },
  { value: 'homestay', label: 'Homestay' },
  { value: 'activity', label: 'Activity' },
  { value: 'other', label: 'Other' },
]

const emptyService = { type: 'guide', name: '', description: '', contactInfo: '', address: '' }

// Turns an attraction from the API into plain form values (everything is a string)
function toFormState(a = {}) {
  return {
    name: a.name || '',
    description: a.description || '',
    district: a.district || 'Galle',
    town: a.town || '',
    category: a.category || CATEGORIES[0],
    activities: (a.activities || []).join(', '),
    facilities: (a.facilities || []).join(', '),
    directions: a.directions || '',
    bestTimeToVisit: a.bestTimeToVisit || '',
    entryFee: a.entryFee || '',
    openingHours: a.openingHours || '',
    latitude: a.location?.latitude ?? '',
    longitude: a.location?.longitude ?? '',
    images: a.images?.length ? a.images.map((i) => ({ url: i.url, caption: i.caption || '' })) : [],
    localServices: (a.localServices || []).map((s) => ({ ...emptyService, ...s })),
  }
}

const splitList = (text) => text.split(',').map((x) => x.trim()).filter(Boolean)

// Reusable for both "create" and "edit". Parent passes initial values + onSubmit(data).
export default function AttractionForm({ initial, onSubmit, submitLabel = 'Save attraction' }) {
  const [form, setForm] = useState(() => toFormState(initial))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  async function handleFiles(event) {
    const files = [...event.target.files]
    event.target.value = '' // lets the same file be chosen again
    setUploadError('')
    setUploading(true)
    try {
      for (const file of files.slice(0, 10 - form.images.length)) {
        const url = await uploadImage(file)
        setForm((f) => ({ ...f, images: [...f.images, { url, caption: '' }] }))
      }
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setUploading(false)
    }
  }

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const setRow = (listName, index, field, value) =>
    setForm((f) => ({
      ...f,
      [listName]: f[listName].map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    }))
  const addRow = (listName, row) => setForm((f) => ({ ...f, [listName]: [...f[listName], row] }))
  const removeRow = (listName, index) =>
    setForm((f) => ({ ...f, [listName]: f[listName].filter((_, i) => i !== index) }))

  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = 'Enter the attraction name.'
    if (form.description.trim().length < 20) e.description = 'Write at least 20 characters about this place.'
    if (!form.town.trim()) e.town = 'Enter the town or village.'
    const hasLat = form.latitude !== ''
    const hasLng = form.longitude !== ''
    if (hasLat !== hasLng) e.latitude = 'Enter both latitude and longitude, or leave both empty.'
    if (hasLat && (Number.isNaN(Number(form.latitude)) || Math.abs(Number(form.latitude)) > 90)) e.latitude = 'Latitude must be between -90 and 90.'
    if (hasLng && (Number.isNaN(Number(form.longitude)) || Math.abs(Number(form.longitude)) > 180)) e.longitude = 'Longitude must be between -180 and 180.'
    return e
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    const found = validate()
    setErrors(found)
    setServerError('')
    if (Object.keys(found).length) return

    const payload = {
      name: form.name,
      description: form.description,
      district: form.district,
      town: form.town,
      category: form.category,
      directions: form.directions,
      bestTimeToVisit: form.bestTimeToVisit,
      entryFee: form.entryFee,
      openingHours: form.openingHours,
      activities: splitList(form.activities),
      facilities: splitList(form.facilities),
      images: form.images,
      localServices: form.localServices.filter((s) => s.name.trim()),
    }
    if (form.latitude !== '') payload.location = { latitude: Number(form.latitude), longitude: Number(form.longitude) }

    setSaving(true)
    try {
      await onSubmit(payload)
    } catch (err) {
      setServerError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const input =
    'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 dark:border-white/15 dark:bg-slate-800 dark:text-white'
  const fieldError = (name) =>
    errors[name] ? (
      <p role="alert" className="mt-1 text-sm text-red-700 dark:text-rose-300">
        {errors[name]}
      </p>
    ) : null

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      <fieldset className="space-y-4">
        <legend className="font-display text-xl font-bold">Basic details</legend>
        <label className="block font-medium">
          Name
          <input className={input} value={form.name} onChange={set('name')} />
          {fieldError('name')}
        </label>
        <label className="block font-medium">
          Description
          <textarea rows={5} className={input} value={form.description} onChange={set('description')} />
          {fieldError('description')}
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block font-medium">
            District
            <input className={input} value={form.district} onChange={set('district')} />
          </label>
          <label className="block font-medium">
            Town
            <input className={input} value={form.town} onChange={set('town')} />
            {fieldError('town')}
          </label>
          <label className="block font-medium">
            Category
            <select className={input} value={form.category} onChange={set('category')}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-xl font-bold">Activities and facilities</legend>
        <label className="block font-medium">
          Activities (separate with commas)
          <input className={input} value={form.activities} onChange={set('activities')} placeholder="Hiking, Bird Watching" />
        </label>
        <label className="block font-medium">
          Facilities (separate with commas)
          <input className={input} value={form.facilities} onChange={set('facilities')} placeholder="Parking, Toilets" />
        </label>
        <label className="block font-medium">
          How to get there
          <textarea rows={3} className={input} value={form.directions} onChange={set('directions')} />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block font-medium">
            Best time to visit
            <input className={input} value={form.bestTimeToVisit} onChange={set('bestTimeToVisit')} />
          </label>
          <label className="block font-medium">
            Entry fee
            <input className={input} value={form.entryFee} onChange={set('entryFee')} />
          </label>
          <label className="block font-medium">
            Opening hours
            <input className={input} value={form.openingHours} onChange={set('openingHours')} />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block font-medium">
            Latitude (optional)
            <input className={input} inputMode="decimal" value={form.latitude} onChange={set('latitude')} />
            {fieldError('latitude')}
          </label>
          <label className="block font-medium">
            Longitude (optional)
            <input className={input} inputMode="decimal" value={form.longitude} onChange={set('longitude')} />
          </label>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-display text-xl font-bold">Images</legend>
        {uploadError && (
          <p role="alert" className="text-sm text-red-700 dark:text-rose-300">
            {uploadError}
          </p>
        )}
        {form.images.map((img, i) => (
          <div key={img.url} className="grid items-center gap-2 sm:grid-cols-[5rem_1fr_auto]">
            <img src={resolveAssetUrl(img.url)} alt="" className="h-16 w-20 rounded-lg object-cover" />
            <input aria-label={`Image ${i + 1} caption`} className={input} placeholder="Caption" value={img.caption} onChange={(e) => setRow('images', i, 'caption', e.target.value)} />
            <button type="button" onClick={() => removeRow('images', i)} className="rounded-lg px-3 py-2 text-sm underline">
              Remove
            </button>
          </div>
        ))}
        <label className="block font-medium">
          Add photos (JPG, PNG or WebP, up to 5 MB each)
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading || form.images.length >= 10} onChange={handleFiles} className={input} />
        </label>
        {uploading && <p className="text-sm">Uploading…</p>}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-xl font-bold">Local guides and stays</legend>
        {form.localServices.map((s, i) => (
          <div key={i} className="space-y-2 rounded-xl bg-white p-4 ring-1 ring-line dark:bg-slate-900 dark:ring-white/10">
            <div className="grid gap-2 sm:grid-cols-[1fr_2fr]">
              <select aria-label="Service type" className={input} value={s.type} onChange={(e) => setRow('localServices', i, 'type', e.target.value)}>
                {SERVICE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <input aria-label="Service name" className={input} placeholder="Name" value={s.name} onChange={(e) => setRow('localServices', i, 'name', e.target.value)} />
            </div>
            <textarea aria-label="Service description" rows={2} className={input} placeholder="Short description" value={s.description} onChange={(e) => setRow('localServices', i, 'description', e.target.value)} />
            <div className="grid gap-2 sm:grid-cols-2">
              <input aria-label="Contact info" className={input} placeholder="Phone or email" value={s.contactInfo} onChange={(e) => setRow('localServices', i, 'contactInfo', e.target.value)} />
              <input aria-label="Address" className={input} placeholder="Address" value={s.address} onChange={(e) => setRow('localServices', i, 'address', e.target.value)} />
            </div>
            <button type="button" onClick={() => removeRow('localServices', i)} className="text-sm underline">
              Remove this service
            </button>
          </div>
        ))}
        <button type="button" onClick={() => addRow('localServices', { ...emptyService })} className="font-medium text-lagoon underline dark:text-emerald-300">
          Add a guide or stay
        </button>
      </fieldset>

      {serverError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800 ring-1 ring-red-200 dark:bg-rose-950/50 dark:text-rose-200 dark:ring-rose-400/30">
          {serverError}
        </p>
      )}
      <button type="submit" disabled={saving || uploading} className="rounded-lg bg-lagoon px-6 py-3 font-semibold text-white hover:bg-lagoon-dark disabled:opacity-60 dark:bg-emerald dark:hover:bg-emerald-dark">
        {saving ? 'Saving…' : submitLabel}
      </button>
    </form>
  )
}
