import { useCallback, useEffect, useState } from 'react'
import ContributionIcon from '../components/contributions/ContributionIcons'
import DestinationForm from '../components/contributions/DestinationForm'
import MySubmissionsList from '../components/contributions/MySubmissionsList'
import {
  INITIAL_FORM_VALUES,
  buildContributionPayload,
  contributionToFormValues,
  validateContributionForm,
} from '../components/contributions/contributionConstants'
import {
  clearGuestDraft,
  clearLocalDraft,
  createContribution,
  deleteContribution,
  fetchCurrentUser,
  fetchMyContributions,
  getAuthToken,
  loadLocalDraft,
  loginContributor,
  saveLocalDraft,
  submitContributionDraft,
  submitRevision,
  updateContribution,
} from '../services/contributionApi'
import { clearSession, saveSession, saveUser } from '../services/session'

export default function ContributionsPage() {
  const [activeTab, setActiveTab] = useState('form')
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(() => Boolean(getAuthToken()))
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)
  const [showSignIn, setShowSignIn] = useState(false)

  const [formValues, setFormValues] = useState(() => {
    const saved = loadLocalDraft()
    return saved?.values ? { ...INITIAL_FORM_VALUES, ...saved.values } : INITIAL_FORM_VALUES
  })
  const [autoSavedLabel, setAutoSavedLabel] = useState(() => {
    const saved = loadLocalDraft()
    if (!saved?.savedAt) return ''
    const time = new Date(saved.savedAt)
    return Number.isNaN(time.getTime())
      ? ''
      : `Draft restored (${time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
  })
  const [formErrors, setFormErrors] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [submittingMode, setSubmittingMode] = useState(null)

  const [submissions, setSubmissions] = useState([])
  const [summary, setSummary] = useState(null)
  const [listLoading, setListLoading] = useState(false)
  const [listError, setListError] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const [submittingDraftId, setSubmittingDraftId] = useState(null)

  const [banner, setBanner] = useState(null)
  const isRevision = submissions.some((item) => item.id === editingId && item.status === 'approved')

  // Auto-save unsaved new-destination form inputs locally so refreshes don't lose work
  useEffect(() => {
    if (editingId) return undefined
    const hasContent =
      formValues.name.trim() ||
      formValues.town.trim() ||
      formValues.description.trim() ||
      formValues.category ||
      formValues.activities.length > 0 ||
      formValues.images.length > 0
    if (!hasContent) return undefined

    const timer = window.setTimeout(() => {
      const savedAt = saveLocalDraft(formValues)
      if (savedAt) {
        const time = new Date(savedAt)
        setAutoSavedLabel(`Auto-saved locally at ${time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`)
      }
    }, 600)
    return () => window.clearTimeout(timer)
  }, [formValues, editingId])

  const loadSubmissions = useCallback(async () => {
    if (!getAuthToken()) {
      setSubmissions([])
      setSummary(null)
      return
    }
    setListLoading(true)
    setListError('')
    try {
      const data = await fetchMyContributions()
      setSubmissions(data.contributions || [])
      setSummary(data.summary || null)
    } catch (error) {
      setListError(error.message)
    } finally {
      setListLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!getAuthToken()) return
    const controller = new AbortController()
    fetchCurrentUser(controller.signal)
      .then((data) => {
        saveUser(data.user)
        setUser(data.user)
        loadSubmissions()
      })
      .catch((error) => {
        if (controller.signal.aborted) return // the page re-ran the effect; not a login failure
        if (error.status !== 401 && error.status !== 403) return // server offline: keep the session
        clearSession()
        setUser(null)
      })
      .finally(() => setAuthLoading(false))
    return () => controller.abort()
  }, [loadSubmissions])

  const handleLogin = async (event) => {
    event.preventDefault()
    setBanner(null)
    setLoginBusy(true)
    try {
      const data = await loginContributor({ email: loginEmail, password: loginPassword })
      saveSession(data.token, data.user)
      // Move what was typed while signed out to this account, or restore this account's draft
      if (formValues.name || formValues.town || formValues.description) {
        saveLocalDraft(formValues)
      } else {
        const saved = loadLocalDraft()
        if (saved) setFormValues({ ...INITIAL_FORM_VALUES, ...saved.values })
      }
      clearGuestDraft()
      setUser(data.user)
      setLoginPassword('')
      setShowSignIn(false)
      setBanner({ type: 'success', message: `Signed in as ${data.user.name}. You can now save drafts and submit destinations.` })
      await loadSubmissions()
    } catch (error) {
      setBanner({ type: 'error', message: error.message })
    } finally {
      setLoginBusy(false)
    }
  }

  const handleLogout = () => {
    clearSession()
    setUser(null)
    setFormValues(INITIAL_FORM_VALUES)
    setFormErrors({})
    setAutoSavedLabel('')
    setSubmissions([])
    setSummary(null)
    setEditingId(null)
    setBanner({ type: 'info', message: 'You have signed out.' })
  }

  const handlePersist = async (status) => {
    setBanner(null)
    const validationErrors = validateContributionForm(formValues, { isDraft: status === 'draft' })
    setFormErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) {
      setBanner({
        type: 'error',
        message: 'Please fix the highlighted fields before continuing.',
      })
      return
    }

    if (!user) {
      setShowSignIn(true)
      setBanner({
        type: 'info',
        message: 'Sign in with your NicheLanka account to save or submit this suggestion. Your form details are kept intact.',
      })
      return
    }

    setSubmittingMode(status)
    try {
      const payload = buildContributionPayload(formValues)
      if (isRevision) {
        await submitRevision(editingId, payload)
      } else if (editingId) {
        await updateContribution(editingId, { type: formValues.type, status, payload })
      } else {
        await createContribution({ type: formValues.type, status, payload })
      }

      const message = isRevision
        ? 'Change sent for review. The approved version stays live until a moderator accepts it.'
        : status === 'draft'
          ? 'Draft saved. You can finish editing it anytime under My submissions.'
          : editingId
            ? 'Your updated suggestion was submitted for moderator review.'
            : 'Thank you! Your destination suggestion has been submitted for review.'

      setBanner({ type: 'success', message })
      if (!editingId) {
        clearLocalDraft()
        setAutoSavedLabel('')
      }
      setFormValues(INITIAL_FORM_VALUES)
      setFormErrors({})
      setEditingId(null)
      await loadSubmissions()
      setActiveTab('submissions')
    } catch (error) {
      if (error.fields) {
        setFormErrors(error.fields)
      }
      setBanner({ type: 'error', message: error.message })
    } finally {
      setSubmittingMode(null)
    }
  }

  const handleSubmitDraft = async (item) => {
    setSubmittingDraftId(item.id)
    setBanner(null)
    try {
      await submitContributionDraft(item.id)
      setBanner({ type: 'success', message: `"${item.payload?.name || 'Your draft'}" has been submitted for moderator review.` })
      await loadSubmissions()
    } catch (error) {
      if (error.fields) {
        setFormValues(contributionToFormValues(item))
        setFormErrors(error.fields)
        setEditingId(item.id)
        setActiveTab('form')
        setBanner({
          type: 'error',
          message: `Complete the highlighted fields before submitting this draft: ${error.message}`,
        })
      } else {
        setBanner({ type: 'error', message: error.message })
      }
    } finally {
      setSubmittingDraftId(null)
    }
  }

  const handleEditItem = (item) => {
    setFormValues(contributionToFormValues(item))
    setFormErrors({})
    setEditingId(item.id)
    setActiveTab('form')
    setBanner(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleReviseRejected = (item) => {
    setFormValues(contributionToFormValues(item))
    setFormErrors({})
    setEditingId(null)
    setActiveTab('form')
    setBanner({
      type: 'info',
      message: item.moderatorNote
        ? `Revising "${item.payload?.name || 'submission'}" as a new draft. Moderator note: ${item.moderatorNote}`
        : `Revising "${item.payload?.name || 'submission'}" as a new draft. Update details and resubmit for review.`,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    const saved = loadLocalDraft()
    setFormValues(saved?.values ? { ...INITIAL_FORM_VALUES, ...saved.values } : INITIAL_FORM_VALUES)
    setFormErrors({})
  }

  const handleReset = () => {
    clearLocalDraft()
    setAutoSavedLabel('')
    setFormValues(INITIAL_FORM_VALUES)
    setFormErrors({})
    setBanner(null)
  }

  const handleDeleteDraft = async (id) => {
    setDeletingId(id)
    setBanner(null)
    try {
      await deleteContribution(id)
      setSubmissions((prev) => prev.filter((item) => item.id !== id))
      setSummary((prev) =>
        prev
          ? {
              ...prev,
              total: Math.max(0, prev.total - 1),
              draft: Math.max(0, prev.draft - 1),
            }
          : null
      )
      setBanner({ type: 'success', message: 'Draft deleted.' })
    } catch (error) {
      setBanner({ type: 'error', message: error.message })
    } finally {
      setDeletingId(null)
    }
  }

  const bannerStyles = {
    success: 'border-emerald/30 bg-emerald/10 text-forest dark:text-emerald-200',
    error: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200',
    info: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200',
  }

  return (
    <div className="min-h-screen bg-slate-50 text-charcoal dark:bg-slate-950 dark:text-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-charcoal via-forest to-charcoal text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-14 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-sand/30 bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-sand">
              <ContributionIcon name="sparkles" className="size-4" />
              Community contributions
            </span>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Share a hidden gem in <span className="text-emerald-300">Sri Lanka.</span>
            </h1>
            <p className="mt-3 text-base leading-7 text-white/75">
              Help travellers discover authentic trails, heritage sites, and community-run experiences starting across
              the Galle District.
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md">
            {authLoading ? (
              <p className="text-xs text-white/70">Checking session...</p>
            ) : user ? (
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-xs font-medium text-white/65">Signed in as</p>
                  <p className="text-sm font-bold text-white">{user.name}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/20"
                >
                  <ContributionIcon name="logout" className="size-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSignIn((prev) => !prev)}
                className="text-xs font-bold text-sand underline-offset-4 hover:underline"
              >
                {showSignIn ? 'Hide sign-in form' : 'Sign in to save & submit'}
              </button>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-6 px-5 py-10 lg:px-8">
        {/* Inline Sign-in Panel (temporary until shared auth page is merged) */}
        {!user && showSignIn && (
          <form
            onSubmit={handleLogin}
            className="rounded-3xl border border-charcoal/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900"
          >
            <h2 className="font-display text-lg font-bold text-charcoal dark:text-white">
              Sign in as a contributor
            </h2>
            <p className="mt-1 text-xs text-charcoal/55 dark:text-white/50">
              Use your NicheLanka account credentials to submit new destinations and track approval status.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/60 dark:text-white/60">
                Email
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-charcoal/15 bg-white px-3.5 py-2.5 text-sm font-normal normal-case tracking-normal text-charcoal outline-none focus:border-emerald focus:ring-4 focus:ring-emerald/15 dark:border-white/15 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal/60 dark:text-white/60">
                Password
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-xl border border-charcoal/15 bg-white px-3.5 py-2.5 text-sm font-normal normal-case tracking-normal text-charcoal outline-none focus:border-emerald focus:ring-4 focus:ring-emerald/15 dark:border-white/15 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <button
                type="submit"
                disabled={loginBusy}
                className="rounded-xl bg-emerald px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-dark disabled:opacity-50"
              >
                {loginBusy ? 'Signing in...' : 'Sign in'}
              </button>
            </div>
          </form>
        )}

        {/* Status Banner */}
        {banner && (
          <div
            role={banner.type === 'error' ? 'alert' : 'status'}
            className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${bannerStyles[banner.type] || bannerStyles.info}`}
          >
            <span>{banner.message}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss message"
              className="text-xs font-bold opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Workspace Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-charcoal/10 pb-4 dark:border-white/10" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'form'}
            onClick={() => setActiveTab('form')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              activeTab === 'form'
                ? 'bg-charcoal text-white dark:bg-emerald'
                : 'text-charcoal/65 hover:bg-charcoal/5 hover:text-charcoal dark:text-white/65 dark:hover:bg-white/10'
            }`}
          >
            <ContributionIcon name="plus" className="size-4" />
            {editingId ? 'Edit suggestion' : 'Suggest a destination'}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'submissions'}
            onClick={() => {
              setActiveTab('submissions')
              if (user) loadSubmissions()
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              activeTab === 'submissions'
                ? 'bg-charcoal text-white dark:bg-emerald'
                : 'text-charcoal/65 hover:bg-charcoal/5 hover:text-charcoal dark:text-white/65 dark:hover:bg-white/10'
            }`}
          >
            <ContributionIcon name="list" className="size-4" />
            My submissions
            {submissions.length > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  activeTab === 'submissions'
                    ? 'bg-white/20 text-white'
                    : 'bg-charcoal/10 text-charcoal/70 dark:bg-white/15 dark:text-white/75'
                }`}
              >
                {submissions.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'form' ? (
          <DestinationForm
            values={formValues}
            errors={formErrors}
            editingId={editingId}
            isRevision={isRevision}
            submittingMode={submittingMode}
            autoSavedLabel={autoSavedLabel}
            onChange={(nextValues) => {
              setFormValues(nextValues)
              if (Object.keys(formErrors).length > 0) setFormErrors({})
            }}
            onSaveDraft={() => handlePersist('draft')}
            onSubmitForReview={() => handlePersist('submitted')}
            onCancelEdit={handleCancelEdit}
            onReset={handleReset}
          />
        ) : !user ? (
          <div className="rounded-3xl border border-dashed border-charcoal/15 bg-white py-16 text-center dark:border-white/15 dark:bg-slate-900">
            <ContributionIcon name="info" className="mx-auto size-8 text-emerald" />
            <h3 className="mt-3 font-display text-lg font-bold text-charcoal dark:text-white">
              Sign in to view your submissions
            </h3>
            <p className="mt-1 text-sm text-charcoal/55 dark:text-white/50">
              Track drafts, pending suggestions, and moderator feedback from your account.
            </p>
            <button
              type="button"
              onClick={() => setShowSignIn(true)}
              className="mt-5 rounded-xl bg-emerald px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-dark"
            >
              Sign in
            </button>
          </div>
        ) : (
          <MySubmissionsList
            items={submissions}
            summary={summary}
            loading={listLoading}
            error={listError}
            deletingId={deletingId}
            submittingDraftId={submittingDraftId}
            onRetry={loadSubmissions}
            onEdit={handleEditItem}
            onProposeChange={(item) => {
              // start from the change already waiting, if there is one
              handleEditItem(item.revision ? { ...item, payload: item.revision.payload } : item)
            }}
            onSubmitDraft={handleSubmitDraft}
            onReviseRejected={handleReviseRejected}
            onDelete={handleDeleteDraft}
            onStartNew={() => setActiveTab('form')}
          />
        )}
      </main>
    </div>
  )
}
