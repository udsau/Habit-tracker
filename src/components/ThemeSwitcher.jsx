import { memo } from 'react'
import { Moon, Sun, Palette, Check } from 'lucide-react'

const SCHEMES = [
  {
    id: 'golden',
    label: 'Golden Hour',
    swatch: '#C15B1C',
    ring: 'ring-[#C15B1C]',
  },
  {
    id: 'rose',
    label: 'Rose',
    swatch: '#B66878',
    ring: 'ring-[#B66878]',
  },
]

function ThemeSwitcher({ colorScheme, isDark, onSelectScheme, onToggleMode }) {
  return (
    <div className="card-3d rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="icon-well-3d w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
          <Palette size={19} strokeWidth={2} />
        </div>
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-main)] tracking-tight heading-shadow">
            Theme &amp; Appearance
          </h2>
          <p className="text-[var(--color-text-muted)] text-xs mt-0.5">
            Choose your color sequence and light/dark mode
          </p>
        </div>
      </div>

      {/* Color Sequence: Golden Hour (#C15B1C) vs Rose (#B66878) */}
      <div className="well-3d rounded-xl p-3.5 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[var(--color-text-main)]">Color Sequence</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
            {colorScheme === 'rose' ? 'Rose' : 'Golden Hour'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {SCHEMES.map((scheme) => {
            const active = colorScheme === scheme.id
            return (
              <button
                key={scheme.id}
                type="button"
                onClick={() => onSelectScheme(scheme.id)}
                aria-label={`Select ${scheme.label} color scheme`}
                aria-pressed={active}
                title={scheme.label}
                className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 cursor-pointer border-2 border-white/80 shadow-sm ${
                  active
                    ? `ring-2 ring-offset-2 ring-offset-[var(--color-surface)] ${scheme.ring} scale-105`
                    : 'opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: scheme.swatch }}
              >
                {active && <Check size={16} strokeWidth={3} className="text-white" />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Appearance: Dark Mode On / Off */}
      <div className="well-3d rounded-xl p-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="icon-well-3d w-9 h-9 rounded-lg flex items-center justify-center shrink-0">
            {isDark ? <Moon size={17} strokeWidth={2} /> : <Sun size={17} strokeWidth={2} />}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--color-text-main)]">Dark Mode</p>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
              {isDark ? 'On' : 'Off'}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label="Toggle dark mode"
          onClick={onToggleMode}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer ${
            isDark
              ? 'bg-[var(--color-primary)] border-[var(--color-primary)]'
              : 'bg-[var(--color-surface)] border-[var(--color-border)]'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full shadow-sm transition-transform duration-150 ${
              isDark
                ? 'translate-x-6 bg-[var(--color-surface)]'
                : 'translate-x-1 bg-[var(--color-primary)]'
            }`}
          />
        </button>
      </div>
    </div>
  )
}

export default memo(ThemeSwitcher)
