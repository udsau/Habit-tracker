import { useState, useEffect, useCallback } from 'react'

const COLOR_SCHEME_KEY = 'habitTrackerColorScheme'
const MODE_KEY = 'habitTrackerMode'
const LEGACY_THEME_KEY = 'habitTrackerTheme'

const THEME_COLOR_FALLBACKS = {
  'golden-light': {
    surface: '#FFFFFF',
    primary: '#C15B1C',
    primarySoft: '#FDD132',
    textMain: '#110906',
    textMuted: '#8A6E5D',
    border: '#F6B86C',
    bg: '#FDFBF7',
  },
  'golden-dark': {
    surface: '#1A1310',
    primary: '#F2921D',
    primarySoft: '#4A2B14',
    textMain: '#FDFBF7',
    textMuted: '#B39B8E',
    border: '#3D2619',
    bg: '#0E0A08',
  },
  'rose-light': {
    surface: '#FFFFFF',
    primary: '#B66878',
    primarySoft: '#EFC3CA',
    textMain: '#2D2325',
    textMuted: '#826E72',
    border: '#DAABB5',
    bg: '#FDF8F9',
  },
  'rose-dark': {
    surface: '#1E1618',
    primary: '#D49BA7',
    primarySoft: '#412D31',
    textMain: '#F4E5E6',
    textMuted: '#A38C91',
    border: '#38272A',
    bg: '#120D0E',
  },
}

function normalizeToHex(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback
  const value = raw.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value.toUpperCase()
  if (/^#[0-9a-fA-F]{3}$/.test(value)) {
    const [, r, g, b] = value.match(/^#(.)(.)(.)$/)
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
  }
  const rgbMatch = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i)
  if (rgbMatch) {
    const toHex = (n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0')
    return `#${toHex(rgbMatch[1])}${toHex(rgbMatch[2])}${toHex(rgbMatch[3])}`.toUpperCase()
  }
  return fallback
}

/**
 * Extracts computed theme hex values from :root[data-theme] for native widget sync.
 */
export function getComputedThemeColors(theme = 'golden-light') {
  const fb = THEME_COLOR_FALLBACKS[theme] || THEME_COLOR_FALLBACKS['golden-light']
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      themeSurface: fb.surface,
      themePrimary: fb.primary,
      themePrimarySoft: fb.primarySoft,
      themeText: fb.textMain,
      themeMuted: fb.textMuted,
      themeBorder: fb.border,
      themeBg: fb.bg,
    }
  }

  const styles = getComputedStyle(document.documentElement)
  return {
    themeSurface: normalizeToHex(styles.getPropertyValue('--color-surface'), fb.surface),
    themePrimary: normalizeToHex(styles.getPropertyValue('--color-primary'), fb.primary),
    themePrimarySoft: normalizeToHex(styles.getPropertyValue('--color-primary-soft'), fb.primarySoft),
    themeText: normalizeToHex(styles.getPropertyValue('--color-text-main'), fb.textMain),
    themeMuted: normalizeToHex(styles.getPropertyValue('--color-text-muted'), fb.textMuted),
    themeBorder: normalizeToHex(styles.getPropertyValue('--color-border'), fb.border),
    themeBg: normalizeToHex(styles.getPropertyValue('--color-bg'), fb.bg),
  }
}

function loadColorScheme() {
  try {
    const saved = localStorage.getItem(COLOR_SCHEME_KEY)
    if (saved === 'golden' || saved === 'rose') return saved
  } catch {
    // storage unavailable
  }
  return 'golden'
}

function loadMode() {
  try {
    const saved = localStorage.getItem(MODE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
    const legacy = localStorage.getItem(LEGACY_THEME_KEY)
    if (legacy === 'dark' || legacy === 'light') return legacy
  } catch {
    // storage unavailable
  }
  return 'light'
}

export function useTheme() {
  const [colorScheme, setColorSchemeState] = useState(() => loadColorScheme())
  const [mode, setModeState] = useState(() => loadMode())

  const theme = `${colorScheme}-${mode}`
  const isDark = mode === 'dark'

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem(COLOR_SCHEME_KEY, colorScheme)
      localStorage.setItem(MODE_KEY, mode)
    } catch {
      // ignore storage errors
    }
  }, [colorScheme, mode, theme])

  const setColorScheme = useCallback((nextScheme) => {
    if (nextScheme === 'golden' || nextScheme === 'rose') {
      setColorSchemeState(nextScheme)
    }
  }, [])

  const setMode = useCallback((nextMode) => {
    if (nextMode === 'light' || nextMode === 'dark') {
      setModeState(nextMode)
    }
  }, [])

  const toggleMode = useCallback(() => {
    setModeState((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  return {
    colorScheme,
    mode,
    theme,
    isDark,
    setColorScheme,
    setMode,
    toggleMode,
  }
}
