"use client"

import * as React from "react"
import {
  Drawer as MuiDrawer,
  Box,
  Typography,
  IconButton,
  Backdrop,
} from "@mui/material"
import { Close as CloseIcon } from "@mui/icons-material"

// Context to manage drawer state and direction
interface DrawerContextType {
  open: boolean
  onOpenChange: (open: boolean) => void
  anchor: 'left' | 'right' | 'top' | 'bottom'
}

const DrawerContext = React.createContext<DrawerContextType | undefined>(undefined)

function useDrawerContext() {
  const context = React.useContext(DrawerContext)
  if (!context) {
    throw new Error("Drawer components must be used within a Drawer")
  }
  return context
}

interface DrawerProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  direction?: 'left' | 'right' | 'top' | 'bottom'
  children: React.ReactNode
}

function Drawer({
  open = false,
  onOpenChange = () => {},
  direction = 'bottom',
  children,
}: DrawerProps) {
  return (
    <DrawerContext.Provider 
      value={{ 
        open, 
        onOpenChange, 
        anchor: direction 
      }}
    >
      {children}
    </DrawerContext.Provider>
  )
}

interface DrawerTriggerProps {
  children: React.ReactElement
  asChild?: boolean
}

function DrawerTrigger({ children, asChild }: DrawerTriggerProps) {
  const { onOpenChange } = useDrawerContext()
  
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      onClick: (e: React.MouseEvent) => {
        if (children.props && typeof children.props === 'object' && 'onClick' in children.props) {
          (children.props.onClick as ((e: React.MouseEvent) => void))?.(e)
        }
        onOpenChange(true)
      }
    } as any)
  }
  
  return (
    <Box 
      component="button"
      onClick={() => onOpenChange(true)}
      sx={{ 
        background: 'none', 
        border: 'none', 
        cursor: 'pointer',
        p: 0,
        display: 'inline-flex',
        alignItems: 'center'
      }}
    >
      {children}
    </Box>
  )
}

function DrawerPortal({ children }: { children: React.ReactNode }) {
  // MUI Drawer already handles portaling, so this is just a passthrough
  return <>{children}</>
}

interface DrawerCloseProps {
  children: React.ReactElement
  asChild?: boolean
}

function DrawerClose({ children, asChild }: DrawerCloseProps) {
  const { onOpenChange } = useDrawerContext()
  
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      onClick: (e: React.MouseEvent) => {
        if (children.props && typeof children.props === 'object' && 'onClick' in children.props) {
          (children.props.onClick as ((e: React.MouseEvent) => void))?.(e)
        }
        onOpenChange(false)
      }
    } as any)
  }
  
  return (
    <IconButton 
      onClick={() => onOpenChange(false)}
      sx={{ 
        position: 'absolute',
        right: 8,
        top: 8,
        color: 'text.secondary'
      }}
    >
      <CloseIcon />
    </IconButton>
  )
}

function DrawerOverlay() {
  // MUI Drawer handles overlay automatically, but we can customize it
  return null
}

interface DrawerContentProps {
  className?: string
  children: React.ReactNode
  sx?: any
}

function DrawerContent({ className, children, sx, ...props }: DrawerContentProps) {
  const { open, onOpenChange, anchor } = useDrawerContext()
  
  const getDrawerSx = () => {
    const baseSx = {
      '& .MuiDrawer-paper': {
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        ...sx
      }
    }
    
    switch (anchor) {
      case 'top':
        return {
          ...baseSx,
          '& .MuiDrawer-paper': {
            ...baseSx['& .MuiDrawer-paper'],
            maxHeight: '80vh',
            borderBottomLeftRadius: 8,
            borderBottomRightRadius: 8,
            borderBottom: '1px solid',
            borderColor: 'divider'
          }
        }
      case 'bottom':
        return {
          ...baseSx,
          '& .MuiDrawer-paper': {
            ...baseSx['& .MuiDrawer-paper'],
            maxHeight: '80vh',
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8,
            borderTop: '1px solid',
            borderColor: 'divider'
          }
        }
      case 'left':
        return {
          ...baseSx,
          '& .MuiDrawer-paper': {
            ...baseSx['& .MuiDrawer-paper'],
            width: '75%',
            maxWidth: { xs: '75%', sm: 400 },
            borderRight: '1px solid',
            borderColor: 'divider'
          }
        }
      case 'right':
        return {
          ...baseSx,
          '& .MuiDrawer-paper': {
            ...baseSx['& .MuiDrawer-paper'],
            width: '75%',
            maxWidth: { xs: '75%', sm: 400 },
            borderLeft: '1px solid',
            borderColor: 'divider'
          }
        }
      default:
        return baseSx
    }
  }
  
  return (
    <DrawerPortal>
      <MuiDrawer
        anchor={anchor}
        open={open}
        onClose={() => onOpenChange(false)}
        sx={getDrawerSx()}
        {...props}
      >
        {anchor === 'bottom' && (
          <Box
            sx={{
              mx: 'auto',
              mt: 2,
              height: 8,
              width: 100,
              bgcolor: 'action.disabled',
              borderRadius: 1,
              flexShrink: 0
            }}
          />
        )}
        {children}
      </MuiDrawer>
    </DrawerPortal>
  )
}

interface DrawerHeaderProps {
  className?: string
  children: React.ReactNode
  sx?: any
}

function DrawerHeader({ className, children, sx, ...props }: DrawerHeaderProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        p: 2,
        ...sx
      }}
      {...props}
    >
      {children}
    </Box>
  )
}

interface DrawerFooterProps {
  className?: string
  children: React.ReactNode
  sx?: any
}

function DrawerFooter({ className, children, sx, ...props }: DrawerFooterProps) {
  return (
    <Box
      sx={{
        mt: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        p: 2,
        ...sx
      }}
      {...props}
    >
      {children}
    </Box>
  )
}

interface DrawerTitleProps {
  className?: string
  children: React.ReactNode
  sx?: any
}

function DrawerTitle({ className, children, sx, ...props }: DrawerTitleProps) {
  return (
    <Typography
      variant="h6"
      component="h2"
      sx={{
        fontWeight: 600,
        color: 'text.primary',
        ...sx
      }}
      {...props}
    >
      {children}
    </Typography>
  )
}

interface DrawerDescriptionProps {
  className?: string
  children: React.ReactNode
  sx?: any
}

function DrawerDescription({ className, children, sx, ...props }: DrawerDescriptionProps) {
  return (
    <Typography
      variant="body2"
      sx={{
        color: 'text.secondary',
        ...sx
      }}
      {...props}
    >
      {children}
    </Typography>
  )
}

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
}
