"use client"

import React from "react"
import { useSession } from "next-auth/react"
import { usePathname } from "next/navigation"
import {
  Toolbar,
  Box,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Typography,
  IconButton,
  Menu,
  MenuItem,
} from "@mui/material"
import {
  Logout as LogoutIcon,
  Notifications as NotificationsIcon,
  MoreVert as MoreVertIcon,
} from "@mui/icons-material"
import {
  IconDashboard,
  IconMoneybag,
  IconUsersGroup,
  IconBraces,
  IconLogs,
  IconChartLine,
  IconSettings,
  IconHelp,
} from "@tabler/icons-react"
import Link from "next/link"
import Image from "next/image"
import { signOut } from "next-auth/react"
import { hasPermission } from "@/utils/permissions"

const drawerWidth = "288px"

const data = {
  user: {
    name: "",
    email: "",
    avatar: "",
    permissions: [] as string[],
  },
  navMain: [
    { title: "Scans", url: "/scans", icon: IconDashboard, permissions: [] },
    {
      title: "Topup",
      url: "/topup",
      icon: IconMoneybag,
      permissions: ["topup:send"],
    },
    {
      title: "Notifications",
      url: "/notifications",
      icon: NotificationsIcon,
      permissions: [],
    },
    {
      title: "Users",
      url: "/users",
      icon: IconUsersGroup,
      permissions: ["user:create"],
    },
    {
      title: "Configuration",
      url: "/config",
      icon: IconBraces,
      permissions: ["config:description_add"],
    },
    {
      title: "Analytics",
      url: "/analytics",
      icon: IconChartLine,
      permissions: [],
    },
    {
      title: "Logs",
      url: "/logs",
      icon: IconLogs,
      permissions: ["user:delete"],
    },
    {
      title: "Audit Logs",
      url: "/audit-logs",
      icon: IconLogs,
      permissions: ["user:delete"],
    },

  ],
  navSecondary: [
    { title: "Settings", url: "/settings", icon: IconSettings },
    { title: "Get Help", url: "/get-help", icon: IconHelp },
  ],
}

export function AppSidebar() {
  const { data: session } = useSession()
  const pathname = usePathname()

  // Use session data directly instead of copying to global object
  const userPermissions = session?.user.permissions ?? []
  const userName = session?.user.username ?? ""
  const userEmail = session?.user.email ?? ""
  const userAvatar = session?.user.image ?? "/placeholder.png"

  return (
    <Box
      sx={{
        width: drawerWidth,
        height: "100vh",
        bgcolor: "var(--sidebar)",
        color: "var(--sidebar-foreground)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <Toolbar sx={{ justifyContent: "center", py: 4 }}>
        <Box sx={{ width: 200 }}>
          <Image src="/logo.png" alt="logo" width={167} height={85} priority />
        </Box>
      </Toolbar>

      <List>
        {data.navMain
          .filter((item) =>
            hasPermission(userPermissions, item.permissions || [])
          )
          .map((item) => {
            const Icon = item.icon
            return (
              <ListItemButton
                key={item.title}
                component={Link}
                href={item.url}
                selected={pathname === item.url}
                sx={{
                  px: 2,
                  py: 1,
                  "&.Mui-selected": {
                    backgroundColor: "var(--sidebar-accent)",
                    color: "var(--primary)",
                  },
                  "&.Mui-selected:hover": {
                    backgroundColor: "var(--sidebar-accent)",
                  },
                  borderRadius: "10px",
                  margin: "0 0 10px 20px",
                }}
              >
                <ListItemIcon sx={{ color: "inherit", minWidth: 32 }}>
                  <Icon size={20} />
                </ListItemIcon>
                <ListItemText
                  primary={item.title}
                  primaryTypographyProps={{
                    variant: "body2",
                    noWrap: true,
                    sx: { fontSize: ".8rem" },
                  }}
                />
              </ListItemButton>
            )
          })}
      </List>

      <List sx={{ mt: "auto" }}>
        {data.navSecondary.map((item) => {
          const Icon = item.icon
          return (
            <ListItemButton
              key={item.title}
              component={Link}
              href={item.url}
              selected={pathname === item.url}
              sx={{
                px: 3,
                py: 1,
                "&.Mui-selected": {
                  backgroundColor: "var(--sidebar-accent)",
                  color: "var(--primary)",
                },
                "&.Mui-selected:hover": {
                  backgroundColor: "var(--sidebar-accent)",
                },
                borderRadius: "10px",
                margin: "0 0 10px 20px",
              }}
            >
              <ListItemIcon sx={{ color: "inherit", minWidth: 32 }}>
                <Icon size={15} />
              </ListItemIcon>
              <ListItemText
                primary={item.title}
                primaryTypographyProps={{
                  variant: "body2",
                  noWrap: true,
                  sx: { fontSize: "0.875rem" },
                }}
              />
            </ListItemButton>
          )
        })}
      </List>

      {/* ✅ MUI NavUser at the bottom */}
              <Box
          sx={{
            px: 2,
            pt: 1,
            pb: 2,
            width: "100%",
            bgcolor: "var(--sidebar)",
            borderTop: "1px solid var(--sidebar-border)",
          }}
        >
        <NavUserMenuContainer userName={userName} userEmail={userEmail} userAvatar={userAvatar} />
      </Box>
    </Box>
  )
}

// 🔻 Container for the user profile with clickable functionality
function NavUserMenuContainer({ userName, userEmail, userAvatar }: { userName: string, userEmail: string, userAvatar: string }) {
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null)
  const open = Boolean(anchorEl)

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  return (
    <>
      <Box
        onClick={handleClick}
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          bgcolor: "var(--sidebar)",
          borderRadius: 2,
          px: 2,
          py: 1,
          cursor: "pointer",
          "&:hover": { bgcolor: "var(--sidebar-accent)" },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Avatar
            alt={userName}
            src={userAvatar}
            sx={{ width: 32, height: 32, borderRadius: 2 }}
          />
          <Box sx={{ display: "flex", flexDirection: "column" }}>
            <Typography variant="body2" noWrap>
              {userName}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: "var(--muted-foreground)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth:200,
              }}
              noWrap
            >
              {userEmail}
            </Typography>

          </Box>
        </Box>

        <IconButton 
          onClick={(e) => {
            e.stopPropagation()
            setAnchorEl(e.currentTarget)
          }}
          sx={{ color: "var(--sidebar-foreground)" }}
        >
          <MoreVertIcon fontSize="small" />
        </IconButton>
      </Box>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        onClick={handleClose}
        PaperProps={{
          sx: {
            bgcolor: "var(--popover)",
            color: "var(--popover-foreground)",
            minWidth: 200,
            borderRadius: 2,
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
          },
        }}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
      >
        <MenuItem>
          <ListItemIcon>
            <NotificationsIcon fontSize="small" sx={{ color: "var(--popover-foreground)" }} />
          </ListItemIcon>
          Notifications
        </MenuItem>
        <MenuItem onClick={() => signOut()}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" sx={{ color: "var(--popover-foreground)" }} />
          </ListItemIcon>
          Log out
        </MenuItem>
      </Menu>
    </>
  )
}
