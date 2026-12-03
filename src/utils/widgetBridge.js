import { Capacitor, registerPlugin } from '@capacitor/core'
import { getToday } from './devClock'
import { getComputedThemeColors } from '../hooks/useTheme'
import {
  getEffectiveWeekDates,
  getTodayKey,
  getWeeklyProgress,
  toISODate,
} from './habitMath'
import { getMonthlyWeeklyScores, getMonthlyHabitStats } from './monthlyStats'

const WidgetBridge = registerPlugin('WidgetBridge')

function loadHistoryMap() {
  try {
    const raw = localStorage.getItem('habitTrackerHistory')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') return parsed
    }
  } catch {
    // ignore storage read errors
  }
  return {}
}

/**
 * Builds today's task list and monthly Analyzer stats for the Android widgets.
 */
export function buildWidgetPayload(habits = [], activeWeekStart = null, accountCreatedAt = null, theme = null) {
  const today = getToday()
  const todayKey = getTodayKey()
  const todayDateISO = toISODate(today)
  const todayLabel = today.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })

  const weekDates = getEffectiveWeekDates(accountCreatedAt)

  const todayTasks = (habits || []).map((h) => {
    const { completed, goal, percent } = getWeeklyProgress(h, weekDates, accountCreatedAt)
    return {
      id: String(h.id),
      name: h.name,
      goal,
      completed: Boolean(h.completedDays?.[todayKey]),
      completedCount: completed,
      percent,
    }
  })

  const historyMap = loadHistoryMap()
  const monthDate = new Date(today.getFullYear(), today.getMonth(), 1)
  const monthLabel = monthDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const weeklyScores = getMonthlyWeeklyScores(
    monthDate,
    historyMap,
    habits,
    activeWeekStart,
    accountCreatedAt
  )
  const { monthlyScore } = getMonthlyHabitStats(weeklyScores, habits, accountCreatedAt)

  const monthlyStats = {
    monthLabel,
    monthlyScore,
    weeks: weeklyScores.map((w) => ({
      weekLabel: w.weekLabel,
      range: w.range,
      percent: w.percent,
      isCurrent: Boolean(activeWeekStart && w.weekStart === activeWeekStart),
    })),
  }

  const activeTheme = theme || document.documentElement.getAttribute('data-theme') || 'golden-light'
  const themeColors = getComputedThemeColors(activeTheme)

  return {
    todayTasks,
    todayLabel,
    todayDateISO,
    todayDayKey: todayKey,
    monthlyStats,
    ...themeColors,
  }
}

export async function syncToWidgets(habits, activeWeekStart, accountCreatedAt, theme = null) {
  if (!Capacitor.isNativePlatform()) return
  try {
    const payload = buildWidgetPayload(habits, activeWeekStart, accountCreatedAt, theme)
    await WidgetBridge.syncWidgetData(payload)
  } catch (err) {
    console.warn('Widget sync failed:', err)
  }
}

export async function syncThemeToWidgets(theme = null) {
  if (!Capacitor.isNativePlatform()) return
  try {
    const activeTheme = theme || document.documentElement.getAttribute('data-theme') || 'golden-light'
    const themeColors = getComputedThemeColors(activeTheme)
    await WidgetBridge.syncTheme(themeColors)
  } catch (err) {
    console.warn('Widget theme sync failed:', err)
  }
}

export async function consumePendingWidgetToggles() {
  if (!Capacitor.isNativePlatform()) return []
  try {
    const res = await WidgetBridge.consumePendingToggles()
    return Array.isArray(res?.toggles) ? res.toggles : []
  } catch (err) {
    console.warn('Reading pending widget toggles failed:', err)
    return []
  }
}

/**
 * Listens for Android Activity resume events (Capacitor native handleOnResume + DOM visibility).
 */
export function subscribeToWidgetResume(onResume) {
  if (typeof onResume !== 'function') return () => {}

  let pluginListener = null
  if (Capacitor.isNativePlatform()) {
    Promise.resolve(WidgetBridge.addListener('appResume', onResume))
      .then((handle) => {
        pluginListener = handle
      })
      .catch(() => {})
  }

  function handleVisibility() {
    if (document.visibilityState === 'visible') {
      onResume()
    }
  }

  document.addEventListener('visibilitychange', handleVisibility)

  return () => {
    document.removeEventListener('visibilitychange', handleVisibility)
    if (pluginListener && typeof pluginListener.remove === 'function') {
      pluginListener.remove()
    }
  }
}
