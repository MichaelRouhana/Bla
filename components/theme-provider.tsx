// components/theme-provider.tsx
"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"
import {
  ThemeProvider as MUIThemeProvider,
  createTheme,
} from "@mui/material/styles"
import CssBaseline from "@mui/material/CssBaseline"

const muiTheme = createTheme({
  palette: {
    mode: "dark",
    background: { default: "#0c0a09", paper: "#0c0a09" },
    text: { primary: "#f2f2f2" },
    primary: { main: "#b2ff94" },
    divider: "rgba(255,255,255,0.12)",
  },
  components: {
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: "#18181b",
          color: "#f2f2f2",
          borderRight: "none",
        },
      },
    },
  },
})

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider {...props}>
      <MUIThemeProvider theme={muiTheme}>
        <CssBaseline />
        {children}
      </MUIThemeProvider>
    </NextThemesProvider>
  )
}
