// components/theme-provider.tsx
"use client"

import * as React from "react"
import {
  ThemeProvider as MUIThemeProvider,
  createTheme,
} from "@mui/material/styles"
import CssBaseline from "@mui/material/CssBaseline"
import { usePathname } from "next/navigation"

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [mode, setMode] = React.useState<'light' | 'dark'>('dark')
  const pathname = usePathname()

  React.useEffect(() => {
    // Check for theme preference on mount
    const checkTheme = () => {
      try {
        const theme = localStorage.getItem('theme')
        if (theme === 'light') {
          setMode('light')
        } else {
          setMode('dark')
        }
      } catch {
        // Default to dark mode if localStorage is not available
        setMode('dark')
      }
    }

    checkTheme()

    // Listen for theme changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'theme') {
        checkTheme()
      }
    }

    window.addEventListener('storage', handleStorageChange)
    
    // Also listen for custom theme change events
    const handleThemeChange = () => {
      checkTheme()
    }
    
    window.addEventListener('themeChange', handleThemeChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('themeChange', handleThemeChange)
    }
  }, [])

  const effectiveMode: 'light' | 'dark' = pathname === '/' ? 'dark' : mode

  const muiTheme = React.useMemo(() => createTheme({
    palette: {
      mode: effectiveMode,
      ...(effectiveMode === 'light' ? {
        background: { 
          default: "#ffffff", 
          paper: "#ffffff" 
        },
        text: { 
          primary: "#1a1a1a" 
        },
        divider: "rgba(0,0,0,0.12)",
      } : {
        background: { 
          default: "#0c0a09", 
          paper: "#1c1917" 
        },
        text: { 
          primary: "#f2f2f2" 
        },
        divider: "rgba(255,255,255,0.12)",
      }),
      primary: { main: effectiveMode === 'dark' ? "#b2ff94" : "#10b981" },
    },
    components: {
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundColor: effectiveMode === 'light' ? "#ffffff" : "#18181b",
            color: effectiveMode === 'light' ? "#1a1a1a" : "#f4f4f5",
            borderRight: "none",
          },
        },
      },
    },
  }), [effectiveMode])

  return (
    <MUIThemeProvider theme={muiTheme}>
      <CssBaseline />
      {children}
    </MUIThemeProvider>
  )
}
