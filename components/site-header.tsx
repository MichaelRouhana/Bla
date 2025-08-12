// components/site-header.tsx
"use client"

import { 
  Box, 
  Divider, 
  Typography, 
  Avatar,
  FormLabel
} from "@mui/material"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { signOut, useSession } from "next-auth/react"

import { usePathname } from "next/navigation"
import { useEffect, useState, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import socket from "@/lib/socket"
import Empersonate from "./ui/Empersonate"
import { useHeaderValue } from "@/context/HeaderValueContext"
import { ThemeToggle } from "./ui/theme-toggle"
import NotificationBadge from "./NotificationBadge"



export function SiteHeader() {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const [credits, setCredits] = useState<number | null>(null)
  const [creditDelta, setCreditDelta] = useState<number | null>(null)
  const { value, setValue } = useHeaderValue()

  useEffect(() => {
    if (session?.user.id) setValue(session.user.id.toString())
  }, [session, setValue])

  useEffect(() => {
    if (!value || !socket) return
    socket.emit("join", { userId: value })

    socket.on("credits:update", (d: { credits: number }) => {
      setCredits((prev) => {
        if (prev != null && d.credits !== prev) {
          const delta = d.credits - prev
          setCreditDelta(delta)
          setTimeout(() => setCreditDelta(null), 2500)
        }
        return d.credits
      })
    })



    return () => {
      if (socket) {
        socket.off("credits:update")
        socket.off("notification:new")
      }
    }
  }, [value])

  const fetchUserData = useCallback(async () => {
    if (status !== "authenticated" || !value) return
    
    try {
      const r1 = await fetch(`/api/user/get-by-id/${value}`)
      if (r1.ok) {
        const userData = await r1.json()
        setCredits(userData.credits)
        console.log("🔄 Credits refreshed:", userData.credits)
      } else {
        console.error("Failed to fetch user data:", r1.status)
      }
      

    } catch (error) {
      console.error("Error fetching user data:", error)
    }
  }, [status, value])

  useEffect(() => {
    fetchUserData()
  }, [fetchUserData])

  // Listen for custom credits update events
  useEffect(() => {
    const handleCreditsUpdate = (event: CustomEvent) => {
      console.log("🔔 Received creditsUpdated event:", event.detail)
      // Re-fetch user data to get updated credits
      fetchUserData()
    }

    window.addEventListener('creditsUpdated', handleCreditsUpdate as EventListener)
    
    return () => {
      window.removeEventListener('creditsUpdated', handleCreditsUpdate as EventListener)
    }
  }, [fetchUserData])



  if (pathname === "/") return null

  return (
    <Box
      component="header"
      sx={{
        display: "flex",
        height: "var(--header-height)",
        width: "100%",
        alignItems: "center",
        backgroundColor: "var(--background)",
        borderBottom: "1px solid var(--border)",
        paddingInline: "1rem",
      }}
    >
      <Box
        sx={{
          display: "flex",
          width: "100%",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        {/* Left side: sidebar trigger + welcome */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            fontSize: "0.875rem",
          }}
        >
          <SidebarTrigger
            style={{
              backgroundColor: "var(--card)",
              border: "1px solid var(--border)",
              padding: "15px",
              borderRadius: "6px",
              color: "var(--foreground)",
            }}
          />
          <Divider
            orientation="vertical"
            sx={{
              height: "1.5rem",
              borderColor: "var(--border)",
            }}
          />
          <Typography
            variant="body2"
            sx={{
              whiteSpace: "nowrap",
              fontSize: "0.875rem",
              color: "var(--foreground)",
            }}
          >
            Welcome, {session?.user.username || "Guest"}!
          </Typography>
        </Box>

        {/* Right side: impersonate + credits + bell + theme toggle + profile */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2.5,
          }}
        >
          {session?.user.permissions.includes("user:delete") && (
            <FormLabel
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.5,
                fontSize: "0.875rem",
                color: "var(--foreground)",
                cursor: "inherit",
              }}
            >
              View as
              <Empersonate onChange={setValue} valuee={value} />
            </FormLabel>
          )}

          <Box
            sx={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              gap: 0.5,
            }}
          >
            <Box
              sx={{
                px: 1,
                py: 0.5,
                borderRadius: 1,
                border: "1px solid",
                borderColor: "var(--border)",
                backgroundColor: "var(--card)",
                boxShadow: 1,
                display: "flex",
                alignItems: "center",
                gap: 0.5,
                color: "var(--primary)",
                fontSize: "0.875rem",
              }}
            >
              Credits:{" "}
              <Typography
                component="span"
                sx={{
                  fontWeight: 600,
                  fontSize: "inherit",
                }}
              >
                {credits}
              </Typography>
            </Box>
            <AnimatePresence>
              {creditDelta != null && (
                <motion.div
                  key={Date.now()}
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 0, y: 30 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 2.5, ease: "easeOut" }}
                  style={{
                    position: "absolute",
                    left: "100%",
                    marginLeft: "8px",
                    fontWeight: "bold",
                    pointerEvents: "none",
                    fontSize: "0.875rem",
                    color: creditDelta > 0 ? "var(--primary)" : "var(--destructive)",
                  }}
                >
                  {creditDelta > 0 ? `+${creditDelta}` : creditDelta}
                </motion.div>
              )}
            </AnimatePresence>
          </Box>

          <NotificationBadge />

          <ThemeToggle />



          <Avatar
            src={session?.user.image || "/placeholder.png"}
            alt="Profile"
            sx={{
              width: 32,
              height: 32,
              cursor: "pointer",
              "&:hover": {
                opacity: 0.8,
              },
            }}
            onClick={() => signOut()}
          />
        </Box>
      </Box>
    </Box>
  )
}
