import { useState, useEffect } from 'react'
import { Trash2, AlertTriangle, User, Calendar, Pencil, Check, X } from 'lucide-react'
import ThemeSwitcher from './ThemeSwitcher'

export default function SettingsPage({
  account,
  onUpdateName,
  colorScheme = 'golden',
  isDark = false,
  onSelectScheme,
  onToggleMode,
}) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditingName, setIsEditingName] = useState(false)
  const [nameInput, setNameInput] = useState(account?.name || '')

  useEffect(() => {
    setNameInput(account?.name || '')
  }, [account?.name])

  function handleSaveName(e) {
    if (e) e.preventDefault()
    const trimmed = nameInput.trim()
    if (!trimmed) return
    if (onUpdateName) onUpdateName(trimmed)
    setIsEditingName(false)
  }

  function handleCancelEditName() {
    setNameInput(account?.name || '')
    setIsEditingName(false)
  }

  function handleConfirmReset() {
    try {
      localStorage.removeItem('habitTrackerAccount')
      localStorage.removeItem('habitTrackerData')
      localStorage.removeItem('habitTrackerHistory')
      localStorage.removeItem('habitTrackerLastWeekStart')
      localStorage.removeItem('devFakeToday')
      localStorage.removeItem('devTestMode')
      localStorage.clear()
    } catch {
      // storage unavailable
    }
    window.location.reload()
  }

  const createdDate = account?.createdAt
    ? new Date(account.createdAt + 'T00:00:00').toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  return (
    <main className="flex flex-col gap-6 p-4 sm:p-6 w-full min-h-screen max-w-6xl mx-auto font-sans">
      {/* ── Page Header ─────────────────────────────────── */}
      <div>
        <h1 className="text-2xl sm:text-4xl font-bold text-[var(--color-text-main)] tracking-tight heading-shadow">Settings</h1>
      </div>

      {/* ── Account Summary Card ─────────────────────────── */}
      {account && (
        <div className="card-3d rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="icon-well-3d w-11 h-11 rounded-xl flex items-center justify-center shrink-0">
                <User size={20} strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="text-[var(--color-text-main)] text-base font-semibold tracking-tight truncate">
                  {account.name}
                </p>
                <div className="flex items-center gap-1.5 text-[var(--color-text-muted)] text-xs mt-0.5">
                  <Calendar size={13} className="text-[var(--color-text-muted)]/80 shrink-0" />
                  <span className="truncate">Tracking since {createdDate || account.createdAt}</span>
                </div>
              </div>
            </div>

            {!isEditingName && onUpdateName && (
              <button
                type="button"
                onClick={() => setIsEditingName(true)}
                className="pill-3d inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[var(--color-text-main)] hover:bg-[var(--color-primary-soft)]/40 text-xs font-semibold transition-colors duration-150 cursor-pointer self-start sm:self-auto shrink-0"
              >
                <Pencil size={13} strokeWidth={2.2} />
                Change Name
              </button>
            )}
          </div>

          {isEditingName && (
            <form
              onSubmit={handleSaveName}
              className="flex items-center gap-2 pt-3 border-t border-[var(--color-border)]/70"
            >
              <input
                type="text"
                autoFocus
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') handleCancelEditName()
                }}
                placeholder="Enter your name"
                className="flex-1 min-w-0 well-3d rounded-xl px-3.5 py-2 text-sm text-[var(--color-text-main)] placeholder:text-[var(--color-text-muted)] outline-none focus:border-[var(--color-primary)]/60 transition-colors"
              />
              <button
                type="submit"
                disabled={!nameInput.trim()}
                className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer ${
                  nameInput.trim()
                    ? 'btn-3d-accent text-on-accent'
                    : 'bg-[var(--color-primary-soft)]/60 text-[var(--color-text-muted)] cursor-not-allowed'
                }`}
              >
                <Check size={14} strokeWidth={2.5} />
                Save
              </button>
              <button
                type="button"
                onClick={handleCancelEditName}
                className="pill-3d inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] text-xs font-medium shrink-0 cursor-pointer"
                title="Cancel"
              >
                <X size={14} strokeWidth={2.2} />
              </button>
            </form>
          )}
        </div>
      )}

      {/* ── Appearance / 4-Theme Switcher ────────────────── */}
      <ThemeSwitcher
        colorScheme={colorScheme}
        isDark={isDark}
        onSelectScheme={onSelectScheme}
        onToggleMode={onToggleMode}
      />

      {/* ── Danger Zone / Reset Option ───────────────────── */}
      <div className="card-3d rounded-2xl p-4 sm:p-6 border-danger/30 flex flex-col gap-4">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-main)] tracking-tight heading-shadow">
            Data Management
          </h2>
          <p className="text-[var(--color-text-muted)] text-xs mt-0.5">
            Control the persistence of your local habit tracker records.
          </p>
        </div>

        <div className="well-3d flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-danger/10 text-danger flex items-center justify-center shrink-0 border border-danger/25">
              <Trash2 size={18} strokeWidth={2} />
            </div>
            <div>
              <p className="text-danger text-sm font-semibold tracking-tight">
                Reset All Data
              </p>
              <p className="text-[var(--color-text-muted)] text-xs mt-0.5 max-w-md">
                Permanently delete all your habits, history, and account info from this browser.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-danger/10 hover:bg-danger text-danger hover:text-white border border-danger/30 text-xs font-semibold transition-colors duration-150 cursor-pointer shadow-sm self-start sm:self-auto shrink-0"
          >
            Reset All Data
          </button>
        </div>
      </div>

      {/* ── Credits Footer ───────────────────────────────── */}
      <footer className="pt-2 pb-2 text-center text-xs text-[var(--color-text-muted)]">
        Designed &amp; Directed by{' '}
        <a
          href="https://github.com/udsau"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium hover:text-[var(--color-primary)] underline underline-offset-2 transition-colors duration-150"
        >
          @udsau
        </a>
      </footer>

      {/* ── Confirmation Modal (solid overlay — no live backdrop-blur) ── */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 animate-fadeIn"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="card-3d will-change-transform rounded-2xl p-6 max-w-md w-full mx-4 sm:mx-auto relative flex flex-col gap-4"
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-danger/10 text-danger flex items-center justify-center border border-danger/25 shrink-0">
                <AlertTriangle size={22} strokeWidth={2.2} />
              </div>
              <div>
                <h3 id="modal-title" className="text-lg font-bold text-[var(--color-text-main)] tracking-tight">
                  Reset All Data?
                </h3>
                <p className="text-danger text-xs font-medium">
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <p className="text-[var(--color-text-muted)] text-sm leading-relaxed">
              This cannot be undone. All your habits and progress will be permanently deleted.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="pill-3d px-4 py-2.5 rounded-xl text-[var(--color-text-main)] hover:bg-[var(--color-primary-soft)]/40 text-xs font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-2.5 rounded-xl bg-danger hover:bg-danger/90 text-white text-xs font-semibold shadow-sm transition-colors duration-150 cursor-pointer"
              >
                Yes, Delete Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
