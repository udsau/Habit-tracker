import { useState, useMemo, useEffect, useCallback } from 'react'
import {
  Award,
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  BarChart3,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts'
import { useWeekHistory } from '../hooks/useWeekHistory'
import { getMonthlyWeeklyScores, getMonthlyHabitStats } from '../utils/monthlyStats'
import { getToday } from '../utils/devClock'
import YearlyHeatmap from './YearlyHeatmap'

// Custom tooltip for monthly weekly chart (solid surface — no backdrop-blur)
function CustomMonthlyTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload
    return (
      <div className="card-3d rounded-xl px-4 py-2.5">
        <p className="text-[var(--color-text-main)] text-xs font-bold">{data.weekLabel}</p>
        <p className="text-[var(--color-text-muted)] text-[11px] mb-1.5">{data.range}</p>
        <p className="text-[var(--color-text-main)] text-sm font-extrabold flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-primary)]" />
          <span>{data.percent}% completion</span>
        </p>
      </div>
    )
  }
  return null
}

export default function AnalyticsPage({ account, habitsData }) {
  const { habits = [], activeWeekStart } = habitsData || {}
  const { history } = useWeekHistory()

  const accountCreatedAt = account?.createdAt || null

  // Month navigation state — starts on the current month
  const [selectedMonthDate, setSelectedMonthDate] = useState(() => {
    const today = getToday()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })

  // Keep month synchronized if history updates
  useEffect(() => {
    function handleHistoryUpdate() {
      setSelectedMonthDate(prev => new Date(prev.getFullYear(), prev.getMonth(), 1))
    }
    window.addEventListener('habitHistoryUpdated', handleHistoryUpdate)
    return () => {
      window.removeEventListener('habitHistoryUpdated', handleHistoryUpdate)
    }
  }, [])

  const goToPreviousMonth = useCallback(() => {
    setSelectedMonthDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
  }, [])

  const goToNextMonth = useCallback(() => {
    setSelectedMonthDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
  }, [])

  const resetToCurrentMonth = useCallback(() => {
    const today = getToday()
    setSelectedMonthDate(new Date(today.getFullYear(), today.getMonth(), 1))
  }, [])

  const monthLabel = selectedMonthDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const shortMonth = selectedMonthDate.toLocaleDateString('en-US', {
    month: 'short',
  })

  // 1. Get weekly scores for weeks overlapping this month that have actually started
  const monthlyWeeklyScores = useMemo(() => {
    return getMonthlyWeeklyScores(
      selectedMonthDate,
      history,
      habits,
      activeWeekStart,
      accountCreatedAt
    )
  }, [selectedMonthDate, history, habits, activeWeekStart, accountCreatedAt])

  // 2. Compute monthly consistency stats based on the selected month's weeks
  const {
    mostConsistent,
    mostInconsistent,
    hasMeaningfulData,
    hasVariance,
  } = useMemo(() => {
    return getMonthlyHabitStats(monthlyWeeklyScores, habits, accountCreatedAt)
  }, [monthlyWeeklyScores, habits, accountCreatedAt])

  return (
    <main className="flex flex-col gap-6 p-4 sm:p-6 w-full min-h-screen max-w-6xl mx-auto font-sans">
      {/* ── Page Header ─────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-4xl font-bold text-[var(--color-text-main)] tracking-tight heading-shadow">Analytics</h1>

        {/* Month Selector in Header */}
        <div className="pill-3d flex items-center gap-1.5 rounded-2xl p-1.5 self-start sm:self-auto">
          <button
            onClick={goToPreviousMonth}
            className="p-2 rounded-xl text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-primary-soft)]/50 transition-colors cursor-pointer"
            title="Previous Month"
            aria-label="Previous Month"
          >
            <ChevronLeft size={18} />
          </button>

          <span className="text-sm font-bold text-[var(--color-text-main)] px-3 min-w-[130px] text-center select-none">
            {monthLabel}
          </span>

          <button
            onClick={goToNextMonth}
            className="p-2 rounded-xl text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-primary-soft)]/50 transition-colors cursor-pointer"
            title="Next Month"
            aria-label="Next Month"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* ── Consistent / Inconsistent Stat Cards ─────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Card 1: Consistent Habit */}
        <div className="card-3d card-3d-hover rounded-2xl p-5 flex flex-col justify-between h-auto min-h-[160px] sm:h-[176px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--color-text-muted)] text-xs font-semibold uppercase tracking-wider">
              Consistent
            </span>
            <div className="icon-well-3d w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
              <Award size={18} strokeWidth={2.2} />
            </div>
          </div>

          <div className="my-auto min-h-0">
            {hasMeaningfulData && mostConsistent && mostConsistent.habits?.length > 0 ? (
              mostConsistent.habits.length === 1 ? (
                <p className="text-xl font-bold text-[var(--color-text-main)] truncate tracking-tight" title={mostConsistent.habits[0].name}>
                  {mostConsistent.habits[0].name}
                </p>
              ) : (
                <div className="flex flex-col gap-1 min-h-0">
                  <div className="max-h-16 overflow-y-auto pr-1.5 scrollbar-subtle">
                    <p className="text-sm font-bold text-[var(--color-text-main)] leading-snug">
                      {mostConsistent.habits.map((h, i) => (
                        <span key={h.id || h.name}>
                          {h.name}{i < mostConsistent.habits.length - 1 ? ', ' : ''}
                        </span>
                      ))}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-[var(--color-primary)] tracking-wider shrink-0">
                    {mostConsistent.habits.length} habits tied
                  </span>
                </div>
              )
            ) : (
              <p className="text-xl font-bold text-[var(--color-text-main)] tracking-tight">—</p>
            )}
          </div>

          <p className="text-[var(--color-text-muted)] text-xs">
            {hasMeaningfulData && mostConsistent && mostConsistent.habits?.length > 0
              ? `${mostConsistent.percent}% avg in ${shortMonth}`
              : 'No data yet'}
          </p>
        </div>

        {/* Card 2: Inconsistent Habit */}
        <div className="card-3d card-3d-hover rounded-2xl p-5 flex flex-col justify-between h-auto min-h-[160px] sm:h-[176px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--color-text-muted)] text-xs font-semibold uppercase tracking-wider">
              Inconsistent
            </span>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-danger/10 border border-danger/30 shrink-0 shadow-sm">
              <AlertTriangle size={18} strokeWidth={2.2} className="text-danger" />
            </div>
          </div>

          <div className="my-auto min-h-0">
            {hasMeaningfulData && hasVariance && mostInconsistent && mostInconsistent.habits?.length > 0 ? (
              mostInconsistent.habits.length === 1 ? (
                <p className="text-xl font-bold text-danger truncate tracking-tight" title={mostInconsistent.habits[0].name}>
                  {mostInconsistent.habits[0].name}
                </p>
              ) : (
                <div className="flex flex-col gap-1 min-h-0">
                  <div className="max-h-16 overflow-y-auto pr-1.5 scrollbar-subtle">
                    <p className="text-sm font-bold text-danger leading-snug">
                      {mostInconsistent.habits.map((h, i) => (
                        <span key={h.id || h.name}>
                          {h.name}{i < mostInconsistent.habits.length - 1 ? ', ' : ''}
                        </span>
                      ))}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-[var(--color-primary)] tracking-wider shrink-0">
                    {mostInconsistent.habits.length} habits tied
                  </span>
                </div>
              )
            ) : (
              <p className="text-xl font-bold text-[var(--color-text-main)] tracking-tight">—</p>
            )}
          </div>

          <p className="text-[var(--color-text-muted)] text-xs">
            {hasMeaningfulData && hasVariance && mostInconsistent && mostInconsistent.habits?.length > 0
              ? `${mostInconsistent.percent}% avg in ${shortMonth}`
              : hasMeaningfulData && !hasVariance
              ? 'No variance — all habits equally consistent'
              : 'No data yet'}
          </p>
        </div>
      </div>

      {/* ── Main Chart: Weekly Breakdown for Selected Month ─ */}
      <div className="card-3d rounded-2xl p-4 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="icon-well-3d w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
              <BarChart3 size={19} />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--color-text-main)] tracking-tight heading-shadow">
              Weekly Completion Breakdown
            </h2>
          </div>

          <div className="pill-3d flex items-center gap-1 rounded-xl p-1">
            <button
              onClick={goToPreviousMonth}
              className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-primary-soft)]/50 transition-colors cursor-pointer"
              title="Previous Month"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs font-bold text-[var(--color-text-main)] px-2.5 py-0.5 select-none">
              {monthLabel}
            </span>
            <button
              onClick={goToNextMonth}
              className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-primary-soft)]/50 transition-colors cursor-pointer"
              title="Next Month"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Chart View or Empty State */}
        {monthlyWeeklyScores.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-[var(--color-text-muted)]">
            <Calendar size={36} className="text-[var(--color-text-muted)]/50 mb-3" />
            <p className="text-sm font-semibold text-[var(--color-text-main)]">
              No weeks have started yet for {monthLabel}
            </p>
            <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-sm">
              Weeks fully in the future do not appear in this chart. They will appear naturally as each Monday arrives.
            </p>
            <button
              onClick={resetToCurrentMonth}
              className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold btn-3d-accent text-on-accent cursor-pointer"
            >
              Back to Current Month
            </button>
          </div>
        ) : (
          <div className="w-full h-72 pt-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyWeeklyScores}
                margin={{ top: 15, right: 15, left: -20, bottom: 0 }}
              >
                <CartesianGrid stroke="var(--color-border)" strokeOpacity={0.45} vertical={false} />
                <XAxis
                  dataKey="weekLabel"
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12, fontWeight: 500 }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--color-border)' }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--color-border)' }}
                  tickFormatter={v => `${v}%`}
                />
                <Tooltip
                  content={<CustomMonthlyTooltip />}
                  cursor={{ fill: 'var(--color-primary-soft)', fillOpacity: 0.28 }}
                />
                <Bar dataKey="percent" radius={[8, 8, 0, 0]} maxBarSize={64}>
                  {monthlyWeeklyScores.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.weekStart === activeWeekStart ? 'var(--chart-active)' : 'var(--color-primary)'}
                      opacity={entry.percent === 0 ? 0.35 : 0.92}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* ── GitHub-Style Yearly Activity Heatmap ────────── */}
      <YearlyHeatmap
        habits={habits}
        history={history}
        activeWeekStart={activeWeekStart}
        accountCreatedAt={accountCreatedAt}
      />
    </main>
  )
}
