import { getToday } from './devClock.js'
import { getMondayOf, midnight, parseAccountDate, toISODate } from './habitMath.js'

const DAY_KEYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function buildHistoryMap(history) {
  const map = {}
  if (Array.isArray(history)) {
    for (const item of history) {
      if (item && item.weekStart) map[item.weekStart] = item
    }
  } else if (history && typeof history === 'object') {
    Object.assign(map, history)
  }
  return map
}

function getIntensityLevel(completedCount, totalHabits) {
  if (completedCount <= 0 || totalHabits <= 0) return 0
  const percent = Math.round((completedCount / totalHabits) * 100)
  if (percent >= 80) return 4
  if (percent >= 51) return 3
  if (percent >= 26) return 2
  return 1
}

/**
 * Builds a Monday-first GitHub-style calendar heatmap matrix for a given year.
 * Returns { weeks, monthLabels, totalCheckIns, activeDays, longestStreak }.
 */
export function buildYearlyHeatmapData(
  year,
  history = [],
  currentHabits = [],
  activeWeekStart = null,
  accountCreatedAt = null
) {
  const jan1 = new Date(year, 0, 1)
  jan1.setHours(0, 0, 0, 0)

  const dec31 = new Date(year, 11, 31)
  dec31.setHours(0, 0, 0, 0)

  const gridStart = getMondayOf(jan1)
  const endWeekMonday = getMondayOf(dec31)
  const gridEnd = new Date(endWeekMonday)
  gridEnd.setDate(gridEnd.getDate() + 6)
  gridEnd.setHours(0, 0, 0, 0)

  const today = midnight(getToday())
  const accountStart = parseAccountDate(accountCreatedAt)
  const historyMap = buildHistoryMap(history)

  const weeks = []
  const monthLabels = []
  let lastLabeledMonth = -1

  let totalCheckIns = 0
  let activeDays = 0
  let longestStreak = 0
  let runningStreak = 0

  const cursor = new Date(gridStart)
  let colIdx = 0

  while (cursor <= gridEnd) {
    const weekMondayISO = toISODate(cursor)

    // Resolve habits snapshot for this week
    let weekHabits = null
    if (activeWeekStart && weekMondayISO === activeWeekStart) {
      weekHabits = currentHabits || []
    } else if (historyMap[weekMondayISO]?.habits) {
      weekHabits = historyMap[weekMondayISO].habits
    }

    const weekDays = []

    for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
      const cellDate = new Date(cursor)
      cellDate.setDate(cursor.getDate() + dayIdx)
      cellDate.setHours(0, 0, 0, 0)

      const inYear = cellDate.getFullYear() === year
      const isFuture = cellDate > today
      const isBeforeAccount = accountStart ? cellDate < accountStart : false
      const dayKey = DAY_KEYS[dayIdx]

      if (inYear && cellDate.getMonth() !== lastLabeledMonth && dayIdx <= 3 && cellDate.getDate() <= 7) {
        // Label the column where the month starts (Mon–Thu) so labels sit over that month's main block
        monthLabels.push({ colIdx, label: MONTH_NAMES[cellDate.getMonth()] })
        lastLabeledMonth = cellDate.getMonth()
      }

      let completedCount = 0
      let totalHabits = 0
      let completedNames = []
      let percent = 0
      let level = 0

      if (inYear && !isFuture && !isBeforeAccount && weekHabits) {
        totalHabits = weekHabits.length
        completedNames = weekHabits
          .filter(h => Boolean(h.completedDays?.[dayKey]))
          .map(h => h.name)
        completedCount = completedNames.length
        percent = totalHabits > 0 ? Math.round((completedCount / totalHabits) * 100) : 0
        level = getIntensityLevel(completedCount, totalHabits)

        totalCheckIns += completedCount
        if (completedCount > 0) {
          activeDays += 1
          runningStreak += 1
          if (runningStreak > longestStreak) longestStreak = runningStreak
        } else {
          runningStreak = 0
        }
      } else if (inYear && !isFuture && !isBeforeAccount) {
        runningStreak = 0
      }

      weekDays.push({
        date: cellDate,
        iso: toISODate(cellDate),
        inYear,
        isFuture,
        isBeforeAccount,
        completedCount,
        totalHabits,
        completedNames,
        percent,
        level,
      })
    }

    weeks.push(weekDays)
    cursor.setDate(cursor.getDate() + 7)
    colIdx += 1
  }

  return {
    weeks,
    monthLabels,
    totalCheckIns,
    activeDays,
    longestStreak,
  }
}
