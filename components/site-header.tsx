// components/site-header.tsx
"use client"

import { 
  Box, 
  Divider, 
  Typography, 
  Popover, 
  IconButton,
  Avatar,
  FormLabel
} from "@mui/material"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { signOut, useSession } from "next-auth/react"

import { Bell } from "lucide-react"
import { usePathname } from "next/navigation"
import { useEffect, useState, useCallback } from "react"
import { Notification } from "@prisma/client"
import { motion, AnimatePresence } from "framer-motion"
import socket from "@/lib/socket"
import Empersonate from "./ui/Empersonate"
import { useHeaderValue } from "@/context/HeaderValueContext"
import { ThemeToggle } from "./ui/theme-toggle"

interface SocketNotification extends Notification {
  _id: string
}

export function SiteHeader() {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [credits, setCredits] = useState<number | null>(null)
  const [creditDelta, setCreditDelta] = useState<number | null>(null)
  const [notificationAnchorEl, setNotificationAnchorEl] = useState<HTMLElement | null>(null)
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

    socket.on("notification:new", (n: SocketNotification) => {
      setNotifications((prev) =>
        prev.find((x) => x.id === n._id) ? prev : [{ ...n, id: n._id }, ...prev]
      )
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
      
      const r2 = await fetch("/api/notifications")
      if (r2.ok) {
        setNotifications(await r2.json())
      } else {
        console.error("Failed to fetch notifications:", r2.status)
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

  const handleNotificationClick = (event: React.MouseEvent<HTMLElement>) => {
    setNotificationAnchorEl(event.currentTarget)
  }

  const handleNotificationClose = () => {
    setNotificationAnchorEl(null)
  }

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

          <IconButton
            onClick={handleNotificationClick}
            sx={{
              position: "relative",
              p: 1,
              color: "var(--foreground)",
            }}
          >
            <Bell size={18} />
            {notifications.some((n) => !n.read) && (
              <>
                                  <Box
                    sx={{
                      position: "absolute",
                      top: 4,
                      right: 4,
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: "var(--primary)",
                      animation: "ping 1s cubic-bezier(0, 0, 0.2, 1) infinite",
                      "@keyframes ping": {
                        "75%, 100%": {
                          transform: "scale(2)",
                          opacity: 0,
                        },
                      },
                    }}
                  />
                  <Box
                    sx={{
                      position: "absolute",
                      top: 4,
                      right: 4,
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: "var(--primary)",
                    }}
                  />
              </>
            )}
          </IconButton>

          <ThemeToggle />

          <Popover
            open={Boolean(notificationAnchorEl)}
            anchorEl={notificationAnchorEl}
            onClose={handleNotificationClose}
            anchorOrigin={{
              vertical: "bottom",
              horizontal: "right",
            }}
            transformOrigin={{
              vertical: "top",
              horizontal: "right",
            }}
            PaperProps={{
              sx: {
                width: 320,
                maxHeight: 384,
                overflowY: "auto",
                p: 2,
                "& > *": {
                  mb: 2,
                },
                "& > *:last-child": {
                  mb: 0,
                },
              },
            }}
          >
            {/* Notifications content here */}
            <Typography variant="body2" color="text.secondary">
              No new notifications
            </Typography>
          </Popover>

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
