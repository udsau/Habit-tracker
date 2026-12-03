import { memo, useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { buildYearlyHeatmapData } from '../utils/yearlyHeatmap'
import { getToday } from '../utils/devClock'
import { toISODate } from '../utils/habitMath'

const DAY_LABELS = [
  { idx: 0, text: 'Mon' },
  { idx: 2, text: 'Wed' },
  { idx: 4, text: 'Fri' },
]

function getCellClass(cell) {
  if (!cell.inYear) return 'hm-cell-out'
  if (cell.isFuture) return 'hm-cell-future'
  switch (cell.level) {
    case 1: return 'hm-cell-1'
    case 2: return 'hm-cell-2'
    case 3: return 'hm-cell-3'
    case 4: return 'hm-cell-4'
    default: return 'hm-cell-0'
  }
}

function YearlyHeatmap({
  habits,
  history,
  activeWeekStart,
  accountCreatedAt,
}) {
  const today = getToday()
  const currentYear = today.getFullYear()
  const todayISO = toISODate(today)

  const minYear = accountCreatedAt
    ? new Date(accountCreatedAt + 'T00:00:00').getFullYear()
    : currentYear - 2

  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [hoveredCell, setHoveredCell] = useState(null)

  const { weeks, monthLabels } = useMemo(() => {
    return buildYearlyHeatmapData(
      selectedYear,
      history,
      habits,
      activeWeekStart,
      accountCreatedAt
    )
  }, [selectedYear, history, habits, activeWeekStart, accountCreatedAt])

  const monthByCol = useMemo(() => {
    const map = {}
    for (const item of monthLabels) {
      map[item.colIdx] = item.label
    }
    return map
  }, [monthLabels])

  // Default detail display: hovered cell, or today's cell when viewing currentYear
  const defaultCell = useMemo(() => {
    for (const week of weeks) {
      for (const day of week) {
        if (day.iso === todayISO && day.inYear) return day
      }
    }
    return null
  }, [weeks, todayISO])

  const activeCell = hoveredCell || defaultCell

  const canGoPrevYear = selectedYear > minYear
  const canGoNextYear = selectedYear < currentYear

  const formattedCellDate = activeCell
    ? activeCell.date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  return (
    <section className="card-3d rounded-2xl p-4 sm:p-6 flex flex-col gap-5">
      {/* ── Header + Year Selector ──────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="icon-well-3d w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
            <CalendarDays size={19} strokeWidth={2.2} />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--color-text-main)] tracking-tight heading-shadow">
            Yearly Habit Activity
          </h2>
        </div>

        {/* Year Switcher Pill */}
        <div className="pill-3d flex items-center gap-1 rounded-xl p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => canGoPrevYear && setSelectedYear(y => y - 1)}
            disabled={!canGoPrevYear}
            title={canGoPrevYear ? `View ${selectedYear - 1}` : 'Earliest year reached'}
            className={`p-1.5 rounded-lg transition-colors ${
              canGoPrevYear
                ? 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-primary-soft)]/50 cursor-pointer'
                : 'text-[var(--color-text-muted)]/35 cursor-not-allowed'
            }`}
          >
            <ChevronLeft size={16} />
          </button>

          <span className="text-xs font-bold text-[var(--color-text-main)] px-3 min-w-[56px] text-center select-none">
            {selectedYear}
          </span>

          <button
            type="button"
            onClick={() => canGoNextYear && setSelectedYear(y => y + 1)}
            disabled={!canGoNextYear}
            title={canGoNextYear ? `View ${selectedYear + 1}` : 'Current year'}
            className={`p-1.5 rounded-lg transition-colors ${
              canGoNextYear
                ? 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-primary-soft)]/50 cursor-pointer'
                : 'text-[var(--color-text-muted)]/35 cursor-not-allowed'
            }`}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* ── Recessed Heatmap Well ───────────────────────────── */}
      <div className="well-3d rounded-2xl p-3 sm:p-4 flex flex-col gap-3">
        <div className="overflow-x-auto scrollbar-subtle pb-1">
          <div className="min-w-[720px] flex flex-col gap-1.5">
            {/* Month labels row */}
            <div className="flex items-center gap-2">
              <div className="w-7 shrink-0" />
              <div
                className="flex-1 grid gap-[3px]"
                style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(10px, 1fr))` }}
              >
                {weeks.map((_, colIdx) => (
                  <div key={colIdx} className="relative h-4">
                    {monthByCol[colIdx] && (
                      <span className="absolute left-0 top-0 text-[10px] font-semibold text-[var(--color-text-muted)]/80 whitespace-nowrap select-none">
                        {monthByCol[colIdx]}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Day rows + squares grid */}
            <div className="flex items-stretch gap-2">
              {/* Day labels (Mon / Wed / Fri) */}
              <div className="w-7 shrink-0 grid grid-rows-7 gap-[3px]">
                {Array.from({ length: 7 }, (_, rowIdx) => {
                  const found = DAY_LABELS.find(d => d.idx === rowIdx)
                  return (
                    <div key={rowIdx} className="flex items-center justify-end pr-1">
                      <span className="text-[10px] font-medium text-[var(--color-text-muted)]/65 leading-none select-none">
                        {found ? found.text : ''}
                      </span>
                    </div>
                  )
                })}
              </div>

              {/* Week columns */}
              <div
                className="flex-1 grid gap-[3px]"
                style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(10px, 1fr))` }}
              >
                {weeks.map((week, colIdx) => (
                  <div key={colIdx} className="grid grid-rows-7 gap-[3px]">
                    {week.map((cell) => {
                      const isToday = cell.iso === todayISO
                      const isSelected = activeCell?.iso === cell.iso
                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          disabled={!cell.inYear}
                          onMouseEnter={() => cell.inYear && setHoveredCell(cell)}
                          onMouseLeave={() => setHoveredCell(null)}
                          onFocus={() => cell.inYear && setHoveredCell(cell)}
                          onClick={() => cell.inYear && setHoveredCell(cell)}
                          aria-label={
                            cell.inYear
                              ? `${cell.iso}: ${cell.completedCount} of ${cell.totalHabits} habits`
                              : undefined
                          }
                            className={`
                            aspect-square w-full rounded-[3px] transition-transform duration-100
                            ${getCellClass(cell)}
                            ${cell.inYear ? 'cursor-pointer hover:scale-125 hover:z-10' : ''}
                            ${isToday ? 'ring-2 ring-[var(--color-primary)]' : ''}
                            ${isSelected && hoveredCell ? 'ring-2 ring-[var(--color-primary)] scale-125 z-10' : ''}
                          `}
                        />
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Inspection bar + Legend ─────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[var(--color-border)]/70">
          {/* Active day detail */}
          <div className="flex items-center gap-2 flex-wrap min-h-[24px]">
            {activeCell ? (
              <>
                <span className="text-xs font-semibold text-[var(--color-text-main)]">{formattedCellDate}</span>
                <span className="text-[var(--color-text-muted)]/60">•</span>
                {activeCell.isFuture ? (
                  <span className="text-xs text-[var(--color-text-muted)]">Upcoming day</span>
                ) : activeCell.isBeforeAccount ? (
                  <span className="text-xs text-[var(--color-text-muted)]">Before tracking started</span>
                ) : activeCell.totalHabits === 0 ? (
                  <span className="text-xs text-[var(--color-text-muted)]">No habits recorded</span>
                ) : (
                  <span className="text-xs font-semibold text-[var(--color-primary)]">
                    {activeCell.completedCount}/{activeCell.totalHabits} completed ({activeCell.percent}%)
                  </span>
                )}
              </>
            ) : (
              <span className="text-xs text-[var(--color-text-muted)]">Hover or tap any square to inspect daily habits</span>
            )}
          </div>

          {/* Color intensity legend */}
          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
            <span className="text-[10px] font-medium text-[var(--color-text-muted)] mr-1">Less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={`w-3 h-3 rounded-[3px] ${getCellClass({ inYear: true, isFuture: false, level: lvl })}`}
              />
            ))}
            <span className="text-[10px] font-medium text-[var(--color-text-muted)] ml-1">More</span>
          </div>
        </div>
      </div>
    </section>
  )
}

export default memo(YearlyHeatmap)
