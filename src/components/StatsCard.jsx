import { memo } from 'react'

function StatsCard({ label, value, subtitle, icon: Icon }) {
  return (
    <div className="card-3d card-3d-hover rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3 flex-1 min-h-[124px] sm:min-h-[140px]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[var(--color-text-muted)] text-[11px] sm:text-xs font-semibold uppercase tracking-wider">{label}</span>
        {Icon && (
          <div className="icon-well-3d w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0">
            <Icon size={17} strokeWidth={2.2} />
          </div>
        )}
      </div>
      <span className="text-[var(--color-text-main)] text-2xl sm:text-3xl font-bold leading-tight tracking-tight">{value}</span>
      {subtitle && <span className="text-[var(--color-text-muted)] text-[11px] sm:text-xs">{subtitle}</span>}
    </div>
  )
}

export default memo(StatsCard)
