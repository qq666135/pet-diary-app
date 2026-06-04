import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const THEMES = {
  orange: {
    name: '暖橘', emoji: '🍊',
    colors: {
      '--bg': '#FFFBF7', '--bg-card': '#FFFFFF',
      '--primary': '#FF8C42', '--primary-dark': '#E6752E', '--primary-light': '#FFF0E8',
      '--accent': '#FF6B9D', '--accent-light': '#FFF0F5',
      '--ai': '#8B5CF6', '--ai-light': '#F3F0FF',
      '--text': '#1F2937', '--text-secondary': '#6B7280', '--text-muted': '#9CA3AF',
      '--border': '#F3E8DD', '--border-light': '#FDF3EB',
      '--header-bg': '#FFF0E8', '--danger': '#EF4444', '--success': '#10B981',
      '--gradient': 'linear-gradient(180deg, #FFFBF7 0%, #FFF5ED 100%)',
    }
  },
  pink: {
    name: '樱花粉', emoji: '🌸',
    colors: {
      '--bg': '#FFF5F7', '--bg-card': '#FFFFFF',
      '--primary': '#F472B6', '--primary-dark': '#DB2777', '--primary-light': '#FCE7F3',
      '--accent': '#FB923C', '--accent-light': '#FFF7ED',
      '--ai': '#A855F7', '--ai-light': '#F5F0FF',
      '--text': '#1F2937', '--text-secondary': '#6B7280', '--text-muted': '#9CA3AF',
      '--border': '#FCE7F3', '--border-light': '#FDF2F8',
      '--header-bg': '#FCE7F3', '--danger': '#EF4444', '--success': '#10B981',
      '--gradient': 'linear-gradient(180deg, #FFF5F7 0%, #FDF2F8 100%)',
    }
  },
  green: {
    name: '森林绿', emoji: '🌿',
    colors: {
      '--bg': '#F6F9F7', '--bg-card': '#FFFFFF',
      '--primary': '#34D399', '--primary-dark': '#059669', '--primary-light': '#ECFDF5',
      '--accent': '#F59E0B', '--accent-light': '#FFFBEB',
      '--ai': '#6366F1', '--ai-light': '#EEF2FF',
      '--text': '#1F2937', '--text-secondary': '#6B7280', '--text-muted': '#9CA3AF',
      '--border': '#D1FAE5', '--border-light': '#ECFDF5',
      '--header-bg': '#D1FAE5', '--danger': '#EF4444', '--success': '#10B981',
      '--gradient': 'linear-gradient(180deg, #F6F9F7 0%, #ECFDF5 100%)',
    }
  },
  blue: {
    name: '天空蓝', emoji: '🌊',
    colors: {
      '--bg': '#F5F9FC', '--bg-card': '#FFFFFF',
      '--primary': '#60A5FA', '--primary-dark': '#2563EB', '--primary-light': '#EFF6FF',
      '--accent': '#F472B6', '--accent-light': '#FDF2F8',
      '--ai': '#8B5CF6', '--ai-light': '#F3F0FF',
      '--text': '#1F2937', '--text-secondary': '#6B7280', '--text-muted': '#9CA3AF',
      '--border': '#DBEAFE', '--border-light': '#EFF6FF',
      '--header-bg': '#DBEAFE', '--danger': '#EF4444', '--success': '#10B981',
      '--gradient': 'linear-gradient(180deg, #F5F9FC 0%, #EFF6FF 100%)',
    }
  },
  purple: {
    name: '奶紫', emoji: '🫐',
    colors: {
      '--bg': '#FAF8FC', '--bg-card': '#FFFFFF',
      '--primary': '#A78BFA', '--primary-dark': '#7C3AED', '--primary-light': '#F3F0FF',
      '--accent': '#F9A8D4', '--accent-light': '#FDF2F8',
      '--ai': '#818CF8', '--ai-light': '#EEF2FF',
      '--text': '#1F2937', '--text-secondary': '#6B7280', '--text-muted': '#9CA3AF',
      '--border': '#EDE9FE', '--border-light': '#F5F3FF',
      '--header-bg': '#EDE9FE', '--danger': '#EF4444', '--success': '#10B981',
      '--gradient': 'linear-gradient(180deg, #FAF8FC 0%, #F5F3FF 100%)',
    }
  },
}

export const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(() => localStorage.getItem('pet-theme') || 'orange')
  const [bgImage, setBgImage] = useState(() => localStorage.getItem('pet-bg-image') || '')

  const applyTheme = useCallback((id) => {
    const theme = THEMES[id]
    if (!theme) return
    const root = document.documentElement
    Object.entries(theme.colors).forEach(([key, val]) => {
      root.style.setProperty(key, val)
    })
    localStorage.setItem('pet-theme', id)
    setThemeId(id)
  }, [])

  useEffect(() => {
    applyTheme(themeId)
  }, [])

  const setBackground = (dataUrl) => {
    setBgImage(dataUrl)
    if (dataUrl) {
      localStorage.setItem('pet-bg-image', dataUrl)
    } else {
      localStorage.removeItem('pet-bg-image')
    }
  }

  return (
    <ThemeContext.Provider value={{
      themeId, setTheme: applyTheme, themes: Object.entries(THEMES).map(([k, v]) => ({ id: k, ...v })),
      bgImage, setBackground
    }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be within ThemeProvider')
  return ctx
}
