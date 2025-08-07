"use client"

import React, { useEffect, useState } from "react"
import { IconButton, Tooltip } from "@mui/material"
import { Sun, Moon } from "lucide-react"
import { getInitialTheme, applyTheme } from "@/lib/theme"

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(true) // Default to dark mode
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // Get theme using the utility function
    const initialTheme = getInitialTheme()
    setIsDark(initialTheme === 'dark')
    applyTheme(initialTheme)
    setMounted(true)
  }, [])

  const toggleTheme = () => {
    const newTheme = !isDark
    setIsDark(newTheme)
    applyTheme(newTheme ? 'dark' : 'light')
  }

  // Prevent hydration mismatch by always showing the same icon during SSR
  if (!mounted) {
    return (
      <IconButton
        size="small"
        sx={{
          color: "var(--foreground)",
          backgroundColor: "var(--card)",
          border: "1px solid",
          borderColor: "var(--border)",
          "&:hover": {
            backgroundColor: "var(--accent)",
          },
        }}
      >
        <Moon size={18} />
      </IconButton>
    )
  }

  return (
    <Tooltip title={isDark ? "Switch to light mode" : "Switch to dark mode"}>
      <IconButton
        onClick={toggleTheme}
        size="small"
        sx={{
          color: "var(--foreground)",
          backgroundColor: "var(--card)",
          border: "1px solid",
          borderColor: "var(--border)",
          "&:hover": {
            backgroundColor: "var(--accent)",
          },
        }}
      >
        {isDark ? <Moon size={18} /> : <Sun size={18} />}
      </IconButton>
    </Tooltip>
  )
} 