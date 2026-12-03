import { useState } from 'react'
import { Sparkles, ArrowRight } from 'lucide-react'

export default function OnboardingScreen({ onCreateAccount }) {
  const [name, setName] = useState('')

  const isValid = name.trim().length > 0

  function handleSubmit(e) {
    e.preventDefault()
    if (!isValid) return
    onCreateAccount(name.trim())
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md card-3d rounded-2xl p-8 flex flex-col gap-6">
        {/* Brand icon / logo */}
        <div className="icon-well-3d w-12 h-12 rounded-xl flex items-center justify-center">
          <Sparkles size={24} strokeWidth={2.2} />
        </div>

        {/* Headings */}
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-main)] tracking-tight heading-shadow">
            Welcome to Habit Tracker
          </h1>
          <p className="text-[var(--color-text-muted)] text-sm mt-1">
            Let's get you set up. What should we call you?
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="userName" className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              Your Name
            </label>
            <input
              id="userName"
              type="text"
              autoFocus
              placeholder="e.g. Alex"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full well-3d rounded-xl px-4 py-3 text-[var(--color-text-main)] placeholder:text-[var(--color-text-muted)]/60
                         outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]
                         transition-colors duration-150 text-base"
            />
          </div>

          <button
            type="submit"
            disabled={!isValid}
            className={`
              mt-2 w-full py-3.5 px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2
              transition-[transform,opacity] duration-150
              ${isValid
                ? 'btn-3d-accent text-on-accent cursor-pointer'
                : 'bg-[var(--color-primary-soft)]/60 text-[var(--color-text-muted)] cursor-not-allowed border border-[var(--color-border)] shadow-none'
              }
            `}
          >
            <span>Get Started</span>
            <ArrowRight size={16} strokeWidth={2.5} />
          </button>
        </form>
      </div>
    </div>
  )
}
