// components/theme-provider.tsx
"use client"

import * as React from "react"
import {
  ThemeProvider as MUIThemeProvider,
  createTheme,
} from "@mui/material/styles"
import CssBaseline from "@mui/material/CssBaseline"

const muiTheme = createTheme({
  palette: {
    mode: "dark",
    background: { default: "#0c0a09", paper: "#1c1917" },
    text: { primary: "#f2f2f2" },
    primary: { main: "#b2ff94" },
    divider: "rgba(255,255,255,0.12)",
  },
  components: {
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: "#18181b",
          color: "#f4f4f5",
          borderRight: "none",
        },
      },
    },
  },
})

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <MUIThemeProvider theme={muiTheme}>
      <CssBaseline />
      {children}
    </MUIThemeProvider>
  )
}
