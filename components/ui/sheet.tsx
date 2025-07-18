"use client"

import * as React from "react"
import { 
  Drawer, 
  Box, 
  Typography, 
  IconButton 
} from "@mui/material"
import { XIcon } from "lucide-react"

// Context for managing drawer state
const SheetContext = React.createContext<{
  open: boolean
  onOpenChange: (open: boolean) => void
} | null>(null)

function Sheet({ 
  children, 
  open, 
  onOpenChange, 
  ...props 
}: {
  children: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
} & React.ComponentProps<"div">) {
  const [internalOpen, setInternalOpen] = React.useState(false)
  
  const isControlled = open !== undefined
  const isOpen = isControlled ? open : internalOpen
  const setOpen = isControlled ? onOpenChange || (() => {}) : setInternalOpen

  return (
    <SheetContext.Provider value={{ open: isOpen, onOpenChange: setOpen }}>
      <Box {...props}>
        {children}
      </Box>
    </SheetContext.Provider>
  )
}

function SheetTrigger({ 
  children, 
  asChild,
  ...props 
}: { 
  children: React.ReactNode
  asChild?: boolean
} & React.ComponentProps<"div">) {
  const context = React.useContext(SheetContext)
  if (!context) throw new Error("SheetTrigger must be used within Sheet")
  
  const handleClick = (event: React.MouseEvent) => {
    context.onOpenChange?.(true)
    if (props.onClick) {
      props.onClick(event as any)
    }
  }

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      onClick: handleClick,
    } as any)
  }
  
  return (
    <Box
      component="div"
      onClick={handleClick}
      sx={{ cursor: 'pointer' }}
      {...props}
    >
      {children}
    </Box>
  )
}

function SheetClose({ 
  children, 
  asChild,
  ...props 
}: { 
  children: React.ReactNode
  asChild?: boolean
} & React.ComponentProps<"div">) {
  const context = React.useContext(SheetContext)
  if (!context) throw new Error("SheetClose must be used within Sheet")
  
  const handleClick = (event: React.MouseEvent) => {
    context.onOpenChange?.(false)
    if (props.onClick) {
      props.onClick(event as any)
    }
  }

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      onClick: handleClick,
    } as any)
  }
  
  return (
    <Box
      component="div"
      onClick={handleClick}
      sx={{ cursor: 'pointer' }}
      {...props}
    >
      {children}
    </Box>
  )
}

function SheetPortal({ 
  children, 
  ...props 
}: { 
  children: React.ReactNode 
}) {
  // MUI Drawer handles portal automatically
  return <>{children}</>
}

function SheetOverlay({ 
  children, 
  ...props 
}: { 
  children: React.ReactNode 
}) {
  // MUI Drawer handles overlay automatically
  return <>{children}</>
}

function SheetContent({
  children,
  side = "right",
  ...props
}: {
  children: React.ReactNode
  side?: "top" | "right" | "bottom" | "left"
} & React.ComponentProps<"div">) {
  const context = React.useContext(SheetContext)
  if (!context) throw new Error("SheetContent must be used within Sheet")

  return (
    <Drawer
      anchor={side}
      open={context.open}
      onClose={() => context.onOpenChange?.(false)}
      sx={{
        '& .MuiDrawer-paper': {
          backgroundColor: 'background.paper',
          boxShadow: 24,
          ...(side === "right" && {
            width: { xs: '75%', sm: '400px' },
            height: '100%',
            borderLeft: '1px solid',
            borderColor: 'divider',
          }),
          ...(side === "left" && {
            width: { xs: '75%', sm: '400px' },
            height: '100%',
            borderRight: '1px solid',
            borderColor: 'divider',
          }),
          ...(side === "top" && {
            width: '100%',
            height: 'auto',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }),
          ...(side === "bottom" && {
            width: '100%',
            height: 'auto',
            borderTop: '1px solid',
            borderColor: 'divider',
          }),
        }
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          position: 'relative',
          height: '100%',
        }}
        {...props}
      >
        {children}
        <IconButton
          onClick={() => context.onOpenChange?.(false)}
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            opacity: 0.7,
            backgroundColor: 'action.hover',
            '&:hover': {
              opacity: 1,
              backgroundColor: 'action.selected',
            },
            '&:focus': {
              outline: '2px solid',
              outlineColor: 'primary.main',
              outlineOffset: '2px',
            },
            borderRadius: '4px',
            zIndex: 1,
          }}
        >
          <XIcon style={{ width: 16, height: 16 }} />
          <Box
            component="span"
            sx={{
              position: 'absolute',
              width: 1,
              height: 1,
              padding: 0,
              margin: -1,
              overflow: 'hidden',
              clip: 'rect(0, 0, 0, 0)',
              whiteSpace: 'nowrap',
              border: 0,
            }}
          >
            Close
          </Box>
        </IconButton>
      </Box>
    </Drawer>
  )
}

function SheetHeader({ 
  children, 
  ...props 
}: React.ComponentProps<"div">) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        p: 2,
      }}
      {...props}
    >
      {children}
    </Box>
  )
}

function SheetFooter({ 
  children, 
  ...props 
}: React.ComponentProps<"div">) {
  return (
    <Box
      sx={{
        marginTop: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        p: 2,
      }}
      {...props}
    >
      {children}
    </Box>
  )
}

function SheetTitle({ 
  children, 
  ...props 
}: React.ComponentProps<"h2">) {
  return (
    <Typography
      variant="h6"
      component="h2"
      sx={{
        color: 'text.primary',
        fontWeight: 600,
        margin: 0,
      }}
      {...props}
    >
      {children}
    </Typography>
  )
}

function SheetDescription({ 
  children, 
  ...props 
}: React.ComponentProps<"p">) {
  return (
    <Typography
      variant="body2"
      component="p"
      sx={{
        color: 'text.secondary',
        fontSize: '0.875rem',
        margin: 0,
      }}
      {...props}
    >
      {children}
    </Typography>
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
