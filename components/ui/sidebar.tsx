"use client"

import * as React from "react"
import { 
  Drawer, 
  List, 
  ListItem, 
  ListItemButton, 
  ListItemIcon, 
  ListItemText, 
  Box, 
  Typography, 
  IconButton, 
  Divider,
  Toolbar,
  useTheme,
  useMediaQuery,
  Tooltip,
  Skeleton,
  Avatar,
  Menu,
  MenuItem,
  Badge,
  TextField,
  Paper
} from "@mui/material"
import { Menu as MenuIcon } from "@mui/icons-material"
import { useDrawer, DrawerProvider } from "@/context/DrawerContext"
import { cn } from "@/lib/utils"

const DRAWER_WIDTH = 288 // 18rem in pixels
const DRAWER_WIDTH_MOBILE = 320 // 20rem in pixels

// MUI Drawer wrapper component
export function Sidebar({
  children,
  variant = "permanent",
  anchor = "left",
  className,
  ...props
}: {
  children: React.ReactNode
  variant?: "permanent" | "temporary" | "persistent"
  anchor?: "left" | "right" | "top" | "bottom"
  className?: string
} & React.ComponentProps<typeof Drawer>) {
  const { open, openMobile, setOpenMobile, isMobile } = useDrawer()
  
  if (isMobile) {
    return (
      <Drawer
        variant="temporary"
        anchor={anchor}
        open={openMobile}
        onClose={() => setOpenMobile(false)}
        sx={{
          "& .MuiDrawer-paper": {
            width: DRAWER_WIDTH_MOBILE,
            boxSizing: "border-box",
          },
        }}
        className={className}
        {...props}
      >
        {children}
      </Drawer>
    )
  }

  return (
    <Drawer
      variant={variant}
      anchor={anchor}
      open={open}
      sx={{
        width: open ? DRAWER_WIDTH : 0,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: DRAWER_WIDTH,
          boxSizing: "border-box",
          transition: "width 0.2s ease-in-out",
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </Drawer>
  )
}

// MUI List wrapper for sidebar content
export function SidebarContent({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof Box>) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "auto",
      }}
      className={className}
      {...props}
    >
      {children}
    </Box>
  )
}

// MUI Box wrapper for sidebar header
export function SidebarHeader({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof Box>) {
  return (
    <Box
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        gap: 2,
      }}
      className={className}
      {...props}
    >
      {children}
    </Box>
  )
}

// MUI Box wrapper for sidebar footer
export function SidebarFooter({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof Box>) {
  return (
    <Box
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        gap: 2,
        mt: "auto",
      }}
      className={className}
      {...props}
    >
      {children}
    </Box>
  )
}

// MUI Divider wrapper
export function SidebarSeparator({
  className,
  ...props
}: {
  className?: string
} & React.ComponentProps<typeof Divider>) {
  return (
    <Divider
      sx={{ mx: 2, my: 1 }}
      className={className}
      {...props}
    />
  )
}

// MUI Box wrapper for sidebar groups
export function SidebarGroup({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof Box>) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        p: 2,
        gap: 1,
      }}
      className={className}
      {...props}
    >
      {children}
    </Box>
  )
}

// MUI Typography wrapper for group labels
export function SidebarGroupLabel({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof Typography>) {
  return (
    <Typography
      variant="caption"
      sx={{
        px: 2,
        py: 1,
        fontWeight: "medium",
        opacity: 0.7,
        textTransform: "uppercase",
        letterSpacing: "0.05em",
      }}
      className={className}
      {...props}
    >
      {children}
    </Typography>
  )
}

// MUI Box wrapper for group content
export function SidebarGroupContent({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof Box>) {
  return (
    <Box className={className} {...props}>
      {children}
    </Box>
  )
}

// MUI List wrapper for sidebar menu
export function SidebarMenu({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof List>) {
  return (
    <List
      sx={{
        py: 0,
        "& .MuiListItemButton-root": {
          borderRadius: 1,
          mx: 1,
          mb: 0.5,
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </List>
  )
}

// MUI ListItem wrapper
export function SidebarMenuItem({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof ListItem>) {
  return (
    <ListItem
      sx={{ px: 0, py: 0 }}
      className={className}
      {...props}
    >
      {children}
    </ListItem>
  )
}

// MUI ListItemButton wrapper
export function SidebarMenuButton({
  children,
  tooltip,
  isActive = false,
  className,
  onClick,
  ...props
}: {
  children: React.ReactNode
  tooltip?: string
  isActive?: boolean
  className?: string
  onClick?: () => void
} & React.ComponentProps<typeof ListItemButton>) {
  const { state, isMobile } = useDrawer()
  
  const button = (
    <ListItemButton
      selected={isActive}
      onClick={onClick}
      sx={{
        minHeight: 32,
        px: 2,
        py: 1,
        "& .MuiListItemIcon-root": {
          minWidth: 32,
        },
        "&.Mui-selected": {
          backgroundColor: "action.selected",
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </ListItemButton>
  )

  if (tooltip && state === "collapsed" && !isMobile) {
    return (
      <Tooltip title={tooltip} placement="right">
        {button}
      </Tooltip>
    )
  }

  return button
}

// MUI IconButton wrapper for menu actions
export function SidebarMenuAction({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof IconButton>) {
  return (
    <IconButton
      size="small"
      sx={{
        position: "absolute",
        top: 4,
        right: 4,
        opacity: 0.7,
        "&:hover": {
          opacity: 1,
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </IconButton>
  )
}

// MUI Badge wrapper for menu badges
export function SidebarMenuBadge({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof Badge>) {
  return (
    <Badge
      sx={{
        "& .MuiBadge-badge": {
          position: "relative",
          transform: "none",
          minWidth: 20,
          height: 20,
          fontSize: "0.75rem",
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </Badge>
  )
}

// MUI Skeleton wrapper for menu skeleton
export function SidebarMenuSkeleton({
  showIcon = false,
  className,
  ...props
}: {
  showIcon?: boolean
  className?: string
} & React.ComponentProps<typeof ListItem>) {
  return (
    <ListItem className={className} {...props}>
      <ListItemButton>
        {showIcon && (
          <ListItemIcon>
            <Skeleton variant="rectangular" width={20} height={20} />
          </ListItemIcon>
        )}
        <ListItemText
          primary={<Skeleton variant="text" width="60%" />}
        />
      </ListItemButton>
    </ListItem>
  )
}

// MUI List wrapper for sub menus
export function SidebarMenuSub({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof List>) {
  return (
    <List
      sx={{
        pl: 4,
        py: 0,
        "& .MuiListItemButton-root": {
          borderRadius: 1,
          mx: 1,
          mb: 0.5,
          minHeight: 28,
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </List>
  )
}

// MUI ListItem wrapper for sub menu items
export function SidebarMenuSubItem({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof ListItem>) {
  return (
    <ListItem
      sx={{ px: 0, py: 0 }}
      className={className}
      {...props}
    >
      {children}
    </ListItem>
  )
}

// MUI ListItemButton wrapper for sub menu buttons
export function SidebarMenuSubButton({
  children,
  isActive = false,
  className,
  ...props
}: {
  children: React.ReactNode
  isActive?: boolean
  className?: string
} & React.ComponentProps<typeof ListItemButton>) {
  return (
    <ListItemButton
      selected={isActive}
      sx={{
        minHeight: 28,
        px: 2,
        py: 0.5,
        "& .MuiListItemIcon-root": {
          minWidth: 24,
        },
        "&.Mui-selected": {
          backgroundColor: "action.selected",
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </ListItemButton>
  )
}

// MUI IconButton wrapper for sidebar trigger
export function SidebarTrigger({
  className,
  ...props
}: {
  className?: string
} & React.ComponentProps<typeof IconButton>) {
  const { toggleDrawer } = useDrawer()

  return (
    <IconButton
      onClick={toggleDrawer}
      size="small"
      className={className}
      {...props}
    >
      <MenuIcon />
    </IconButton>
  )
}

// MUI TextField wrapper for sidebar input
export function SidebarInput({
  className,
  ...props
}: {
  className?: string
} & React.ComponentProps<typeof TextField>) {
  return (
    <TextField
      size="small"
      variant="outlined"
      fullWidth
      sx={{
        "& .MuiOutlinedInput-root": {
          height: 32,
        },
      }}
      className={className}
      {...props}
    />
  )
}

// MUI Paper wrapper for sidebar inset
export function SidebarInset({
  children,
  className,
  ...props
}: {
  children: React.ReactNode
  className?: string
} & React.ComponentProps<typeof Paper>) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
      className={className}
      {...props}
    >
      {children}
    </Paper>
  )
}

// Legacy compatibility - keep these for now but they just use the new drawer context
export const useSidebar = useDrawer
export const SidebarProvider = DrawerProvider
