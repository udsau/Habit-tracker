import { useState, useCallback, useRef, useEffect } from 'react'
import { useAccount } from './hooks/useAccount'
import { useHabits } from './hooks/useHabits'
import { useTheme } from './hooks/useTheme'
import {
  consumePendingWidgetToggles,
  subscribeToWidgetResume,
  syncToWidgets,
} from './utils/widgetBridge'
import OnboardingScreen from './components/OnboardingScreen'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import AnalyticsPage from './components/AnalyticsPage'
import SettingsPage from './components/SettingsPage'

const PAGE_ORDER = ['home', 'analytics', 'settings']

export default function App() {
  const { account, createAccount, updateAccountName } = useAccount()
  const habitsData = useHabits()
  const { colorScheme, isDark, theme, setColorScheme, toggleMode } = useTheme()
  const [activePage, setActivePage] = useState('home')
  const [navDirection, setNavDirection] = useState('initial')
  const [widgetReady, setWidgetReady] = useState(false)
  const activePageRef = useRef(activePage)
  activePageRef.current = activePage

  const { habits, activeWeekStart, applyWidgetToggles } = habitsData

  const processPendingToggles = useCallback(async () => {
    const toggles = await consumePendingWidgetToggles()
    if (toggles.length > 0) {
      applyWidgetToggles(toggles)
    }
  }, [applyWidgetToggles])

  // Check pending widget toggles on initial launch before pushing React state to widgets
  useEffect(() => {
    let mounted = true
    processPendingToggles().finally(() => {
      if (mounted) setWidgetReady(true)
    })
    const unsubscribe = subscribeToWidgetResume(processPendingToggles)
    return () => {
      mounted = false
      unsubscribe()
    }
  }, [processPendingToggles])

  // Sync today's tasks, monthly Analyzer graph, & active theme to Android widgets on load, habit change, or theme switch
  useEffect(() => {
    if (!widgetReady || !account) return
    syncToWidgets(habits, activeWeekStart, account.createdAt || null, theme)
  }, [widgetReady, account, habits, activeWeekStart, theme])

  // One-time onboarding: if no account exists in localStorage, show onboarding screen only
  if (!account) {
    return <OnboardingScreen onCreateAccount={createAccount} />
  }

  const handleSelectPage = useCallback((nextPage) => {
    const prev = activePageRef.current
    if (nextPage === prev) return
    const prevIdx = PAGE_ORDER.indexOf(prev)
    const nextIdx = PAGE_ORDER.indexOf(nextPage)
    setNavDirection(nextIdx >= prevIdx ? 'forward' : 'backward')
    setActivePage(nextPage)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  function renderPage() {
    if (activePage === 'analytics') {
      return <AnalyticsPage account={account} habitsData={habitsData} />
    }
    if (activePage === 'settings') {
      return (
        <SettingsPage
          account={account}
          onUpdateName={updateAccountName}
          colorScheme={colorScheme}
          isDark={isDark}
          onSelectScheme={setColorScheme}
          onToggleMode={toggleMode}
        />
      )
    }
    return <Dashboard account={account} habitsData={habitsData} />
  }

  const transitionClass =
    navDirection === 'forward'
      ? 'animate-page-forward'
      : navDirection === 'backward'
        ? 'animate-page-backward'
        : 'animate-fadeIn'

  return (
    <div className="min-h-screen flex flex-col md:flex-row font-sans overflow-x-clip">
      <Sidebar activePage={activePage} setActivePage={handleSelectPage} />
      {/* pl-0 on mobile, md:pl-24 clears the fixed desktop sidebar (w-16 + left-4 margin + gap) */}
      {/* pb-24 on mobile ensures bottom nav bar doesn't overlap page content */}
      <div className="flex-1 pl-0 pb-24 md:pl-24 md:pb-6 min-w-0 overflow-x-clip">
        <div key={activePage} className={transitionClass}>
          {renderPage()}
        </div>
      </div>
    </div>
  )
}
