// lib/theme.ts
export function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') {
    return 'dark' // Default for SSR
  }
  
  try {
    const savedTheme = localStorage.getItem('theme')
    return savedTheme === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark' // Default if localStorage is not available
  }
}

export function applyTheme(theme: 'light' | 'dark') {
  if (typeof window === 'undefined') return
  
  if (theme === 'light') {
    document.documentElement.classList.remove('dark')
  } else {
    document.documentElement.classList.add('dark')
  }
  
  try {
    localStorage.setItem('theme', theme)
    // Dispatch custom event for Material UI theme provider
    window.dispatchEvent(new CustomEvent('themeChange'))
  } catch {
    // Ignore localStorage errors
  }
} 