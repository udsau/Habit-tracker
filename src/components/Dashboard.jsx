import { useState, useEffect, useMemo, useCallback } from 'react'
import { ChevronLeft, ChevronRight, History, Target, Flame, CheckCircle2 } from 'lucide-react'
import { emptyDays } from '../hooks/useHabits'
import { useWeekHistory } from '../hooks/useWeekHistory'
import { getToday } from '../utils/devClock'
import {
  getMondayOf,
  toISODate,
  midnight,
  getEffectiveWeekDatesForMonday,
  formatWeekRangeForDates,
  getOverallProgress,
  getCompletedToday,
  getOverallDayStreaks,
} from '../utils/habitMath'
import StatsCard from './StatsCard'
import ProgressDonut from './ProgressDonut'
import HabitTable from './HabitTable'

export default function Dashboard({ account, habitsData }) {
  const {
    habits = [],
    toggleDay,
    addHabit,
    deleteHabit,
    updateHabitGoal,
    reorderHabits,
    activeWeekStart,
  } = habitsData || {}

  const { history, getWeekByStart } = useWeekHistory()

  const accountCreatedAt = account?.createdAt || null
  const userName         = account?.name || 'friend'

  // Reference date memoized once per mount / day
  const activeReferenceDate = useMemo(() => getToday(), [])
  const todayISO = toISODate(activeReferenceDate)

  // The active week Monday ISO (advances when real rollover occurs)
  const currentActiveMondayISO = useMemo(
    () => activeWeekStart || toISODate(getMondayOf(activeReferenceDate)),
    [activeWeekStart, activeReferenceDate]
  )

  // Account creation week Monday ISO (earliest boundary allowed)
  const accountMondayISO = useMemo(
    () =>
      accountCreatedAt
        ? toISODate(getMondayOf(accountCreatedAt + 'T00:00:00'))
        : currentActiveMondayISO,
    [accountCreatedAt, currentActiveMondayISO]
  )

  // Currently viewed week (defaults to the active week)
  const [selectedMondayISO, setSelectedMondayISO] = useState(currentActiveMondayISO)

  // Keep selected week synchronized if active week advances
  useEffect(() => {
    setSelectedMondayISO(currentActiveMondayISO)
  }, [currentActiveMondayISO])

  const isCurrentWeek = selectedMondayISO === currentActiveMondayISO
  const isReadOnly    = !isCurrentWeek

  // Calculate previous and next week Monday dates for navigation
  const { prevMondayISO, nextMondayISO } = useMemo(() => {
    const prevDate = midnight(selectedMondayISO + 'T00:00:00')
    prevDate.setDate(prevDate.getDate() - 7)
    const nextDate = midnight(selectedMondayISO + 'T00:00:00')
    nextDate.setDate(nextDate.getDate() + 7)
    return {
      prevMondayISO: toISODate(prevDate),
      nextMondayISO: toISODate(nextDate),
    }
  }, [selectedMondayISO])

  // Navigation guards:
  // Cannot go before account creation week
  const canGoBack =
    prevMondayISO >= accountMondayISO &&
    (Boolean(getWeekByStart(prevMondayISO)) || prevMondayISO === accountMondayISO)

  // Cannot navigate forward beyond the active current week
  const canGoForward = selectedMondayISO < currentActiveMondayISO

  const handlePrevWeek = useCallback(() => {
    if (canGoBack) setSelectedMondayISO(prevMondayISO)
  }, [canGoBack, prevMondayISO])

  const handleNextWeek = useCallback(() => {
    if (canGoForward) setSelectedMondayISO(nextMondayISO)
  }, [canGoForward, nextMondayISO])

  const handleCurrentWeek = useCallback(() => {
    setSelectedMondayISO(currentActiveMondayISO)
  }, [currentActiveMondayISO])

  // Week dates for the currently selected week (memoized for stable child props)
  const weekDates = useMemo(() => {
    const viewedMondayDate = midnight(selectedMondayISO + 'T00:00:00')
    return getEffectiveWeekDatesForMonday(viewedMondayDate, accountCreatedAt)
  }, [selectedMondayISO, accountCreatedAt])

  const weekRange = useMemo(
    () => formatWeekRangeForDates(weekDates.map(w => w.date)),
    [weekDates]
  )

  // Determine which habits to display
  const displayedHabits = useMemo(() => {
    if (!isReadOnly) return habits
    const historicalEntry = getWeekByStart(selectedMondayISO)
    return historicalEntry?.habits || habits.map(h => ({
      ...h,
      completedDays: emptyDays(),
    }))
  }, [isReadOnly, habits, getWeekByStart, selectedMondayISO])

  const overallPercent = useMemo(
    () => getOverallProgress(displayedHabits, weekDates, accountCreatedAt),
    [displayedHabits, weekDates, accountCreatedAt]
  )

  const completedToday = useMemo(
    () => getCompletedToday(habits),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [habits, todayISO]
  )

  const { currentStreak, bestStreak } = useMemo(
    () =>
      getOverallDayStreaks(
        history,
        habits,
        currentActiveMondayISO,
        accountCreatedAt,
        activeReferenceDate
      ),
    [history, habits, currentActiveMondayISO, accountCreatedAt, activeReferenceDate]
  )

  // Total check-ins for past week view
  const totalCheckedIn = useMemo(
    () =>
      displayedHabits.reduce(
        (sum, h) => sum + Object.values(h.completedDays).filter(Boolean).length,
        0
      ),
    [displayedHabits]
  )

  return (
    <main className="flex flex-col gap-6 p-4 sm:p-6 w-full min-h-screen max-w-6xl mx-auto">

      {/* ── Page heading + Week Navigation ──────────────── */}
      <div>
        <p className="text-[var(--color-text-muted)] text-base sm:text-lg font-medium mb-1">Welcome, {userName}.</p>
        <h1 className="text-2xl sm:text-4xl font-bold text-[var(--color-text-main)] tracking-tight heading-shadow">Habit Tracker</h1>

        {/* Date range with week navigator arrows */}
        <div className="flex items-center gap-3 mt-2 flex-wrap">
          <div className="pill-3d flex items-center gap-1.5 rounded-xl px-2.5 py-1.5">
            <button
              onClick={handlePrevWeek}
              disabled={!canGoBack}
              title={canGoBack ? 'Previous week' : 'No earlier week available'}
              className={`p-1 rounded-lg transition-colors ${
                canGoBack
                  ? 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-primary-soft)]/35 cursor-pointer'
                  : 'text-[var(--color-text-muted)] opacity-35 cursor-not-allowed'
              }`}
            >
              <ChevronLeft size={16} strokeWidth={2.5} />
            </button>

            <span className="text-[var(--color-text-main)] text-xs font-semibold px-2 select-none tracking-wide">
              {weekRange}
            </span>

            <button
              onClick={handleNextWeek}
              disabled={!canGoForward}
              title={canGoForward ? 'Next week' : 'Already at current week'}
              className={`p-1 rounded-lg transition-colors ${
                canGoForward
                  ? 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-primary-soft)]/35 cursor-pointer'
                  : 'text-[var(--color-text-muted)] opacity-35 cursor-not-allowed'
              }`}
            >
              <ChevronRight size={16} strokeWidth={2.5} />
            </button>
          </div>

          {/* Past week indicator & jump-back link */}
          {!isCurrentWeek && (
            <div className="flex items-center gap-2.5 text-xs animate-fadeIn">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-primary-soft)]/45 border border-[var(--color-border)] text-[var(--color-primary)] font-semibold">
                <History size={13} strokeWidth={2} className="text-[var(--color-primary)]" />
                Viewing past week — read only
              </span>
              <button
                onClick={handleCurrentWeek}
                className="text-[var(--color-text-muted)] hover:text-[var(--color-primary)] font-medium underline underline-offset-2 transition-colors cursor-pointer"
              >
                Back to current week
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Habit table (primary check-in card first) ────── */}
      <HabitTable
        habits={displayedHabits}
        onToggleDay={isReadOnly ? undefined : toggleDay}
        onAddHabit={isReadOnly ? undefined : addHabit}
        onDeleteHabit={isReadOnly ? undefined : deleteHabit}
        onUpdateGoal={isReadOnly ? undefined : updateHabitGoal}
        onReorder={isReadOnly ? undefined : reorderHabits}
        accountCreatedAt={accountCreatedAt}
        referenceDate={activeReferenceDate}
        weekDates={weekDates}
        isReadOnly={isReadOnly}
      />

      {/* ── Stats row (below the habit section) ──────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatsCard
          label="Total Habits"
          value={displayedHabits.length}
          icon={Target}
          subtitle={displayedHabits.length === 1 ? '1 habit tracked' : `${displayedHabits.length} habits tracked`}
        />
        <StatsCard
          label="Current Streak"
          value={`${currentStreak} ${currentStreak === 1 ? 'Day' : 'Days'}`}
          icon={Flame}
          subtitle={`Best: ${bestStreak} ${bestStreak === 1 ? 'day' : 'days'}`}
        />
        <StatsCard
          label={isCurrentWeek ? 'Completed Today' : 'Total Check-ins'}
          value={isCurrentWeek ? `${completedToday} / ${habits.length}` : `${totalCheckedIn} done`}
          icon={CheckCircle2}
          subtitle={isCurrentWeek ? 'Checked off for today' : 'Total completions this week'}
        />
        <div className="card-3d card-3d-hover rounded-2xl p-4 sm:p-5 flex items-center justify-center min-h-[124px] sm:min-h-[140px]">
          <ProgressDonut percent={overallPercent} size={112} />
        </div>
      </div>

    </main>
  )
}
