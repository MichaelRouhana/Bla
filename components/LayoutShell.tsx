"use client"

import React from "react"
import { Box, CssBaseline } from "@mui/material"
import { AppSidebar } from "./app-sidebar"
import { SiteHeader } from "./site-header"
import { useSession } from "next-auth/react"
import { usePathname } from "next/navigation"
import { useDrawer } from "@/context/DrawerContext"

const SIDEBAR_WIDTH = 288 // 18rem in pixels

interface LayoutShellProps {
  children: React.ReactNode
}

export function LayoutShell({ children }: LayoutShellProps) {
  const { status } = useSession()
  const pathname = usePathname()
  const { open } = useDrawer()

  // Always show login page layout for the login route
  const isLoginPage = pathname === "/"
  
  // Don't show sidebar/header on login page
  if (isLoginPage) {
    return (
      <>
        <CssBaseline />
        <Box component="main" sx={{ width: "100%", minHeight: "100vh" }}>
          {children}
        </Box>
      </>
    )
  }

  // For all other pages, wait for session to load and show authenticated layout
  // This prevents the flash of content without sidebar/header during login transition
  if (status === "loading") {
    return (
      <>
        <CssBaseline />
        <Box component="main" sx={{ width: "100%", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {/* You can add a loading spinner here if desired */}
          {children}
        </Box>
      </>
    )
  }

  // If not authenticated and not on login page, redirect will be handled by middleware
  // But still render the authenticated layout to prevent layout shift
  return (
    <>
      <CssBaseline />
      <Box sx={{ display: "flex", minHeight: "100vh" }}>
        {/* Responsive Sidebar */}
        <Box
          component="nav"
          sx={{
            width: open ? SIDEBAR_WIDTH : 0,
            flexShrink: 0,
            position: "fixed",
            height: "100vh",
            left: 0,
            top: 0,
            zIndex: 1200,
            overflow: "hidden",
            transition: "width 0.3s ease-in-out",
          }}
        >
          <Box
            sx={{
              width: SIDEBAR_WIDTH,
              height: "100%",
              transform: open ? "translateX(0)" : `translateX(-${SIDEBAR_WIDTH}px)`,
              transition: "transform 0.3s ease-in-out",
            }}
          >
            <AppSidebar />
          </Box>
        </Box>

        {/* Main Content Area with Header */}
        <Box
          sx={{
            flexGrow: 1,
            minHeight: "100vh",
            marginLeft: open ? `${SIDEBAR_WIDTH}px` : "0px",
            padding: "16px", // Spacing around the entire content area
            display: "flex",
            flexDirection: "column",
            transition: "margin-left 0.3s ease-in-out",
            backgroundColor: "var(--sidebar)", // Match sidebar background for seamless blend
          }}
        >
          {/* Unified Header + Content Section */}
          <Box
            sx={{
              flexGrow: 1,
              display: "flex",
              flexDirection: "column",
              borderRadius: "12px",
              overflow: "hidden",
              boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)",
            }}
          >
            {/* Header */}
            <SiteHeader />
            
            {/* Scrollable Content Area */}
            <Box
              component="main"
              sx={{
                flexGrow: 1,
                overflow: "auto",
                position: "relative",
                backgroundColor: "var(--background)", // Content background
              }}
            >
              {children}
            </Box>
          </Box>
        </Box>
      </Box>
    </>
  )
}
