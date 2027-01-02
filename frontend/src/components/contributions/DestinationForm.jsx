import { useMemo } from 'react'
import { resolveAssetUrl } from '../../lib/assetUrl'
import ContributionIcon from './ContributionIcons'
import ImageLinksInput from './ImageLinksInput'
import TagSelector from './TagSelector'
import {
  CATEGORIES,
  DISTRICTS,
  GALLE_TOWNS,
  SUBMISSION_TYPES,
  SUGGESTED_ACTIVITIES,
  SUGGESTED_FACILITIES,
} from './contributionConstants'

const inputBase =
  'mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none transition placeholder:text-charcoal/35 focus:border-emerald focus:ring-4 focus:ring-emerald/15 dark:bg-slate-900 dark:text-white dark:placeholder:text-white/35'

const fieldClass = (hasError) =>
  `${inputBase} ${hasError ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : 'border-charcoal/15 dark:border-white/15'}`

const labelClass = 'block text-sm font-semibold text-charcoal dark:text-white'

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
      <ContributionIcon name="alert" className="size-3.5 shrink-0" />
      {message}
    </p>
  )
}

export default function DestinationForm({
  values,
  errors = {},
  editingId = null,
  isRevision = false,
  submittingMode = null,
  autoSavedLabel = '',
  onChange,
  onSaveDraft,
  onSubmitForReview,
  onCancelEdit,
  onReset,
}) {
  const isBusy = Boolean(submittingMode)
  const isService = values.type === 'service'
  const errorEntries = Object.entries(errors).filter(([, message]) => Boolean(message))

  const completion = useMemo(() => {
    const checks = [
      values.name.trim().length >= 3,
      Boolean(values.town.trim()),
      Boolean(values.category),
      values.description.trim().length >= 20,
      values.activities.length > 0,
      values.images.length > 0 || Boolean(values.directions.trim()),
    ]
    const done = checks.filter(Boolean).length
    return { done, total: checks.length, percent: Math.round((done / checks.length) * 100) }
  }, [values])

  const setField = (field, value) => {
    onChange({ ...values, [field]: value })
  }

  const coverPreview = values.images.find((img) => img.url.trim())?.url

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        onSubmitForReview()
      }}
      className="grid gap-8 lg:grid-cols-[1.45fr_0.75fr]"
    >
      {/* Main Form Column */}
      <div className="space-y-6">
        {errorEntries.length > 0 && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200"
          >
            <div className="flex items-center gap-2 font-bold">
              <ContributionIcon name="alert" className="size-4 shrink-0" />
              Please review {errorEntries.length} {errorEntries.length === 1 ? 'field' : 'fields'} before submitting:
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-6 text-xs">
              {errorEntries.map(([field, message]) => (
                <li key={field}>{message}</li>
              ))}
            </ul>
          </div>
        )}

        {editingId && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald/25 bg-emerald/10 px-4 py-3 text-sm text-forest dark:border-emerald/35 dark:bg-emerald/15 dark:text-emerald-200">
            <div className="flex items-center gap-2 font-semibold">
              <ContributionIcon name="edit" className="size-4" />
              Editing your saved suggestion
            </div>
            <button
              type="button"
              onClick={onCancelEdit}
              className="text-xs font-bold underline underline-offset-4 hover:text-charcoal dark:hover:text-white"
            >
              Cancel editing
            </button>
          </div>
        )}

        {/* Submission Type */}
        <section className="rounded-3xl border border-charcoal/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900">
          <h2 className="font-display text-lg font-bold text-charcoal dark:text-white">
            1. What are you suggesting?
          </h2>
          <p className="mt-1 text-xs text-charcoal/55 dark:text-white/50">
            Choose whether you’re sharing a hidden spot or a local community-run experience.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Contribution type">
            {SUBMISSION_TYPES.map((option) => {
              const selected = values.type === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setField('type', option.value)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    selected
                      ? 'border-emerald bg-emerald/5 ring-2 ring-emerald/25 dark:bg-emerald/15'
                      : 'border-charcoal/15 hover:border-emerald/50 dark:border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-charcoal dark:text-white">
                      {option.label}
                    </span>
                    <span
                      className={`grid size-5 place-items-center rounded-full border ${
                        selected
                          ? 'border-emerald bg-emerald text-white'
                          : 'border-charcoal/25 dark:border-white/25'
                      }`}
                    >
                      {selected && <ContributionIcon name="check" className="size-3.5" />}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-charcoal/60 dark:text-white/55">
                    {option.description}
                  </p>
                </button>
              )
            })}
          </div>
        </section>

        {/* Basic Information */}
        <section className="rounded-3xl border border-charcoal/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <ContributionIcon name="map" className="size-5 text-emerald" />
            <h2 className="font-display text-lg font-bold text-charcoal dark:text-white">
              2. Basic details
            </h2>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="contrib-name" className={labelClass}>
                {isService ? 'Service or experience name' : 'Destination name'} *
              </label>
              <input
                id="contrib-name"
                type="text"
                maxLength={120}
                value={values.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder={isService ? 'e.g. Koggala Lake Traditional Boat Ride' : 'e.g. Neluwa Hidden Forest Waterfall'}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'contrib-name-error' : undefined}
                className={fieldClass(errors.name)}
              />
              <FieldError id="contrib-name-error" message={errors.name} />
            </div>

            <div>
              <label htmlFor="contrib-district" className={labelClass}>
                District *
              </label>
              <select
                id="contrib-district"
                value={values.district}
                onChange={(e) => setField('district', e.target.value)}
                className={fieldClass(false)}
              >
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="contrib-town" className={labelClass}>
                Town or village *
              </label>
              <input
                id="contrib-town"
                type="text"
                list="galle-town-options"
                maxLength={80}
                value={values.town}
                onChange={(e) => setField('town', e.target.value)}
                placeholder="e.g. Habaraduwa"
                aria-invalid={Boolean(errors.town)}
                aria-describedby={errors.town ? 'contrib-town-error' : undefined}
                className={fieldClass(errors.town)}
              />
              <datalist id="galle-town-options">
                {GALLE_TOWNS.map((town) => (
                  <option key={town} value={town} />
                ))}
              </datalist>
              <FieldError id="contrib-town-error" message={errors.town} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="contrib-category" className={labelClass}>
                Category *
              </label>
              <select
                id="contrib-category"
                value={values.category}
                onChange={(e) => setField('category', e.target.value)}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={errors.category ? 'contrib-category-error' : undefined}
                className={fieldClass(errors.category)}
              >
                <option value="">Select a category...</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              <FieldError id="contrib-category-error" message={errors.category} />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="contrib-description" className={labelClass}>
                  Why is this place special? *
                </label>
                <span className="text-xs text-charcoal/45 dark:text-white/45">
                  {values.description.trim().length}/2000
                </span>
              </div>
              <textarea
                id="contrib-description"
                rows={4}
                maxLength={2000}
                value={values.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="Share what visitors can see, local culture or ecology highlights, and any safety tips..."
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'contrib-desc-error' : undefined}
                className={fieldClass(errors.description)}
              />
              <FieldError id="contrib-desc-error" message={errors.description} />
            </div>
          </div>
        </section>

        {/* Activities & Facilities */}
        <section className="rounded-3xl border border-charcoal/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <ContributionIcon name="sparkles" className="size-5 text-emerald" />
            <h2 className="font-display text-lg font-bold text-charcoal dark:text-white">
              3. Activities & facilities
            </h2>
          </div>

          <div className="mt-5 space-y-6">
            <TagSelector
              id="custom-activity-input"
              label="Activities visitors can enjoy"
              helperText="Pick from common tags or add your own local activity."
              suggestions={SUGGESTED_ACTIVITIES}
              selected={values.activities}
              onChange={(items) => setField('activities', items)}
              placeholder="e.g. Canoeing, Spice Garden Tour"
            />
            <TagSelector
              id="custom-facility-input"
              label="Available facilities"
              helperText="Let visitors know what basics are available nearby."
              suggestions={SUGGESTED_FACILITIES}
              selected={values.facilities}
              onChange={(items) => setField('facilities', items)}
              placeholder="e.g. Bicycle rental, First aid"
            />
          </div>
        </section>

        {/* Visitor Logistics */}
        <section className="rounded-3xl border border-charcoal/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <ContributionIcon name="clock" className="size-5 text-emerald" />
            <h2 className="font-display text-lg font-bold text-charcoal dark:text-white">
              4. Visitor guidance (optional)
            </h2>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            <div>
              <label htmlFor="contrib-best-time" className={labelClass}>
                Best time to visit
              </label>
              <input
                id="contrib-best-time"
                type="text"
                maxLength={120}
                value={values.bestTimeToVisit}
                onChange={(e) => setField('bestTimeToVisit', e.target.value)}
                placeholder="e.g. Dec – Apr mornings"
                className={fieldClass(false)}
              />
            </div>
            <div>
              <label htmlFor="contrib-fee" className={labelClass}>
                Entry fee / cost
              </label>
              <input
                id="contrib-fee"
                type="text"
                maxLength={100}
                value={values.entryFee}
                onChange={(e) => setField('entryFee', e.target.value)}
                placeholder="e.g. Free / LKR 500"
                className={fieldClass(false)}
              />
            </div>
            <div>
              <label htmlFor="contrib-hours" className={labelClass}>
                Opening hours
              </label>
              <input
                id="contrib-hours"
                type="text"
                maxLength={160}
                value={values.openingHours}
                onChange={(e) => setField('openingHours', e.target.value)}
                placeholder="e.g. Daily 6:00 AM – 6:00 PM"
                className={fieldClass(false)}
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="contrib-directions" className={labelClass}>
                Directions & access notes
              </label>
              <textarea
                id="contrib-directions"
                rows={2}
                maxLength={600}
                value={values.directions}
                onChange={(e) => setField('directions', e.target.value)}
                placeholder="How to reach it from the nearest main town, bus route, or landmark..."
                className={fieldClass(false)}
              />
            </div>

            <div>
              <label htmlFor="contrib-lat" className={labelClass}>
                Latitude
              </label>
              <input
                id="contrib-lat"
                type="number"
                step="any"
                min="-90"
                max="90"
                value={values.latitude}
                onChange={(e) => setField('latitude', e.target.value)}
                placeholder="6.0535"
                className={fieldClass(errors.location)}
              />
            </div>
            <div>
              <label htmlFor="contrib-lng" className={labelClass}>
                Longitude
              </label>
              <input
                id="contrib-lng"
                type="number"
                step="any"
                min="-180"
                max="180"
                value={values.longitude}
                onChange={(e) => setField('longitude', e.target.value)}
                placeholder="80.2210"
                className={fieldClass(errors.location)}
              />
            </div>
            <div className="flex items-end pb-2 text-xs text-charcoal/50 dark:text-white/45">
              Optional decimal coordinates help moderators verify the exact spot.
            </div>
            {errors.location && (
              <div className="sm:col-span-3 -mt-3">
                <FieldError message={errors.location} />
              </div>
            )}
          </div>
        </section>

        {/* Contact Info (Highlighted for local services) */}
        <section className="rounded-3xl border border-charcoal/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <ContributionIcon name="phone" className="size-5 text-emerald" />
            <h2 className="font-display text-lg font-bold text-charcoal dark:text-white">
              5. Local contact info {isService ? '*' : '(optional)'}
            </h2>
          </div>
          <p className="mt-1 text-xs text-charcoal/55 dark:text-white/50">
            {isService
              ? 'Provide a phone number or email. If approved, the contact name, phone and email are shown publicly, so get that person’s permission first.'
              : 'Optional contact details for a caretaker, local guide, or community association.'}
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="contrib-contact-name" className={labelClass}>
                Contact person
              </label>
              <input
                id="contrib-contact-name"
                type="text"
                maxLength={100}
                value={values.contactName}
                onChange={(e) => setField('contactName', e.target.value)}
                placeholder="e.g. Sunil Perera"
                className={fieldClass(false)}
              />
            </div>
            <div>
              <label htmlFor="contrib-contact-phone" className={labelClass}>
                Phone {isService ? '*' : ''}
              </label>
              <input
                id="contrib-contact-phone"
                type="tel"
                maxLength={40}
                value={values.contactPhone}
                onChange={(e) => setField('contactPhone', e.target.value)}
                placeholder="+94 77 123 4567"
                aria-invalid={Boolean(errors.contactPhone)}
                className={fieldClass(errors.contactPhone)}
              />
              <FieldError message={errors.contactPhone} />
            </div>
            <div>
              <label htmlFor="contrib-contact-email" className={labelClass}>
                Email
              </label>
              <input
                id="contrib-contact-email"
                type="email"
                maxLength={120}
                value={values.contactEmail}
                onChange={(e) => setField('contactEmail', e.target.value)}
                placeholder="guide@example.com"
                aria-invalid={Boolean(errors.contactEmail)}
                className={fieldClass(errors.contactEmail)}
              />
              <FieldError message={errors.contactEmail} />
            </div>
          </div>
        </section>

        {/* Photos */}
        <section className="rounded-3xl border border-charcoal/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900">
          <ImageLinksInput
            images={values.images}
            onChange={(images) => setField('images', images)}
            error={errors.images}
          />
        </section>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-charcoal/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={editingId ? onCancelEdit : onReset}
              disabled={isBusy}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-charcoal/65 transition hover:bg-charcoal/5 hover:text-charcoal disabled:opacity-45 dark:text-white/65 dark:hover:bg-white/10 dark:hover:text-white"
            >
              {editingId ? 'Cancel edit' : 'Clear form'}
            </button>
            {autoSavedLabel && !editingId && (
              <span className="text-xs font-medium text-charcoal/45 dark:text-white/45">
                {autoSavedLabel}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isRevision && (
            <button
              type="button"
              onClick={onSaveDraft}
              disabled={isBusy}
              className="inline-flex items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-5 py-2.5 text-sm font-bold text-charcoal transition hover:border-emerald hover:text-emerald disabled:opacity-50 dark:border-white/15 dark:bg-slate-800 dark:text-white"
            >
              <ContributionIcon name="bookmark" className="size-4" />
              {submittingMode === 'draft' ? 'Saving...' : 'Save as draft'}
            </button>
            )}
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald/25 transition hover:bg-emerald-dark disabled:opacity-50"
            >
              <ContributionIcon name="send" className="size-4" />
              {submittingMode === 'submitted'
                ? 'Submitting...'
                : editingId
                  ? 'Update & submit'
                  : 'Submit for review'}
            </button>
          </div>
        </div>
      </div>

      {/* Live Preview Sidebar */}
      <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-3xl border border-charcoal/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-charcoal/60 dark:text-white/60">
              Live card preview
            </h3>
            <span className="rounded-full bg-emerald/10 px-2.5 py-0.5 text-xs font-bold text-emerald">
              {completion.percent}% ready
            </span>
          </div>

          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-charcoal/10 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-emerald transition-all duration-300"
              style={{ width: `${completion.percent}%` }}
            />
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-charcoal/10 bg-slate-50 dark:border-white/10 dark:bg-slate-800/60">
            <div className="relative h-40 bg-gradient-to-br from-forest to-charcoal">
              {coverPreview ? (
                <img src={resolveAssetUrl(coverPreview)} alt="Destination preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1.5 text-white/55">
                  <ContributionIcon name="compass" className="size-8" />
                  <span className="text-xs font-medium">Photo preview</span>
                </div>
              )}
              <span className="absolute left-3 top-3 rounded-full bg-charcoal/75 px-2.5 py-1 text-[11px] font-bold text-sand backdrop-blur-sm">
                {values.category || (isService ? 'Local Service' : 'Hidden Gem')}
              </span>
            </div>

            <div className="space-y-2 p-4">
              <div className="flex items-center gap-1 text-xs font-semibold text-emerald">
                <ContributionIcon name="map" className="size-3.5" />
                {values.town.trim() || 'Town'}, {values.district}
              </div>
              <h4 className="font-display text-base font-bold text-charcoal dark:text-white">
                {values.name.trim() || 'Your destination title'}
              </h4>
              <p className="line-clamp-3 text-xs leading-5 text-charcoal/60 dark:text-white/55">
                {values.description.trim() || 'Your description will appear here so moderators can review the story clearly.'}
              </p>

              {values.activities.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {values.activities.slice(0, 4).map((activity) => (
                    <span
                      key={activity}
                      className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-charcoal/70 ring-1 ring-charcoal/10 dark:bg-slate-900 dark:text-white/70 dark:ring-white/15"
                    >
                      {activity}
                    </span>
                  ))}
                  {values.activities.length > 4 && (
                    <span className="text-[10px] font-semibold text-charcoal/50 dark:text-white/50">
                      +{values.activities.length - 4} more
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-sand/50 bg-sand/20 p-5 text-xs leading-5 text-charcoal/80 dark:border-sand/25 dark:bg-sand/10 dark:text-sand">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-charcoal dark:text-sand">
            <ContributionIcon name="info" className="size-4 text-gold" />
            Submission guidelines
          </div>
          <ul className="mt-2.5 list-disc space-y-1.5 pl-4">
            <li>Every new suggestion starts as <strong>Pending review</strong> until an admin verifies it.</li>
            <li>You can save unfinished entries as a <strong>Draft</strong> and edit them anytime.</li>
            <li>Avoid sharing exact sensitive wildlife nesting spots or private property details without permission.</li>
          </ul>
        </div>
      </aside>
    </form>
  )
}
