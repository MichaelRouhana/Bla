"use client"

import * as React from "react"
import {
  Popover as MuiPopover,
  Box,
  Paper,
  PopoverOrigin,
  PopoverProps as MuiPopoverProps,
} from "@mui/material"

// Context to manage popover state and anchor element
interface PopoverContextValue {
  open: boolean
  setOpen: (open: boolean) => void
  anchorEl: HTMLElement | null
  setAnchorEl: (element: HTMLElement | null) => void
  anchorOrigin: PopoverOrigin
  transformOrigin: PopoverOrigin
}

const PopoverContext = React.createContext<PopoverContextValue | null>(null)

interface PopoverProps {
  children: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultOpen?: boolean
}

function Popover({ 
  children, 
  open: controlledOpen, 
  onOpenChange, 
  defaultOpen = false 
}: PopoverProps) {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen)
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null)
  const [anchorOrigin, setAnchorOrigin] = React.useState<PopoverOrigin>({
    vertical: 'bottom',
    horizontal: 'center',
  })
  const [transformOrigin, setTransformOrigin] = React.useState<PopoverOrigin>({
    vertical: 'top',
    horizontal: 'center',
  })

  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = React.useCallback((newOpen: boolean) => {
    if (controlledOpen === undefined) {
      setInternalOpen(newOpen)
    }
    onOpenChange?.(newOpen)
  }, [controlledOpen, onOpenChange])

  const contextValue = React.useMemo(() => ({
    open,
    setOpen,
    anchorEl,
    setAnchorEl,
    anchorOrigin,
    transformOrigin,
  }), [open, setOpen, anchorEl, anchorOrigin, transformOrigin])

  return (
    <PopoverContext.Provider value={contextValue}>
      {children}
    </PopoverContext.Provider>
  )
}

interface PopoverTriggerProps {
  children: React.ReactElement<any>
  asChild?: boolean
}

function PopoverTrigger({ children, asChild = false }: PopoverTriggerProps) {
  const context = React.useContext(PopoverContext)
  if (!context) {
    throw new Error('PopoverTrigger must be used within a Popover')
  }

  const { setOpen, setAnchorEl, open } = context

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
    setOpen(!open)
    
    // Call original onClick if it exists
    const originalOnClick = (children.props as any)?.onClick
    if (originalOnClick) {
      originalOnClick(event)
    }
  }

  return React.cloneElement(children, {
    ...children.props,
    onClick: handleClick,
    'aria-expanded': open,
    'aria-haspopup': true,
  } as any)
}

interface PopoverContentProps {
  children: React.ReactNode
  className?: string
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'right' | 'bottom' | 'left'
  sideOffset?: number
  sx?: any
}

function PopoverContent({ 
  children, 
  className, 
  align = 'center', 
  side = 'bottom',
  sideOffset = 4,
  sx,
  ...props 
}: PopoverContentProps) {
  const context = React.useContext(PopoverContext)
  if (!context) {
    throw new Error('PopoverContent must be used within a Popover')
  }

  const { open, setOpen, anchorEl } = context

  // Map align and side to MUI anchor/transform origins
  const getOrigins = () => {
    const anchorOrigin: PopoverOrigin = { vertical: 'bottom', horizontal: 'center' }
    const transformOrigin: PopoverOrigin = { vertical: 'top', horizontal: 'center' }

    // Map side
    switch (side) {
      case 'top':
        anchorOrigin.vertical = 'top'
        transformOrigin.vertical = 'bottom'
        break
      case 'bottom':
        anchorOrigin.vertical = 'bottom'
        transformOrigin.vertical = 'top'
        break
      case 'left':
        anchorOrigin.horizontal = 'left'
        anchorOrigin.vertical = 'center'
        transformOrigin.horizontal = 'right'
        transformOrigin.vertical = 'center'
        break
      case 'right':
        anchorOrigin.horizontal = 'right'
        anchorOrigin.vertical = 'center'
        transformOrigin.horizontal = 'left'
        transformOrigin.vertical = 'center'
        break
    }

    // Map align
    if (side === 'top' || side === 'bottom') {
      switch (align) {
        case 'start':
          anchorOrigin.horizontal = 'left'
          transformOrigin.horizontal = 'left'
          break
        case 'end':
          anchorOrigin.horizontal = 'right'
          transformOrigin.horizontal = 'right'
          break
        case 'center':
        default:
          anchorOrigin.horizontal = 'center'
          transformOrigin.horizontal = 'center'
          break
      }
    } else {
      switch (align) {
        case 'start':
          anchorOrigin.vertical = 'top'
          transformOrigin.vertical = 'top'
          break
        case 'end':
          anchorOrigin.vertical = 'bottom'
          transformOrigin.vertical = 'bottom'
          break
        case 'center':
        default:
          anchorOrigin.vertical = 'center'
          transformOrigin.vertical = 'center'
          break
      }
    }

    return { anchorOrigin, transformOrigin }
  }

  const { anchorOrigin, transformOrigin } = getOrigins()

  const handleClose = () => {
    setOpen(false)
  }

  return (
    <MuiPopover
      open={open}
      anchorEl={anchorEl}
      onClose={handleClose}
      anchorOrigin={anchorOrigin}
      transformOrigin={transformOrigin}
      slotProps={{
        paper: {
          sx: {
            width: 288, // w-72 equivalent (18rem = 288px)
            borderRadius: 1.5, // rounded-md
            boxShadow: 3, // shadow-md equivalent
            border: '1px solid',
            borderColor: 'divider',
            padding: 2, // p-4 equivalent
            backgroundColor: 'background.paper',
            color: 'text.primary',
            marginTop: side === 'bottom' ? `${sideOffset}px` : undefined,
            marginBottom: side === 'top' ? `${sideOffset}px` : undefined,
            marginLeft: side === 'right' ? `${sideOffset}px` : undefined,
            marginRight: side === 'left' ? `${sideOffset}px` : undefined,
            zIndex: 50,
            ...sx,
          },
        },
      }}
      {...props}
    >
      <Box>
        {children}
      </Box>
    </MuiPopover>
  )
}

interface PopoverAnchorProps {
  children: React.ReactElement<any>
}

function PopoverAnchor({ children }: PopoverAnchorProps) {
  const context = React.useContext(PopoverContext)
  if (!context) {
    throw new Error('PopoverAnchor must be used within a Popover')
  }

  const { setAnchorEl } = context
  const refCallback = React.useCallback((node: HTMLElement | null) => {
    if (node) {
      setAnchorEl(node)
    }
    
    // Preserve original ref if it exists
    const originalRef = (children as any).ref
    if (originalRef) {
      if (typeof originalRef === 'function') {
        originalRef(node)
      } else if (originalRef && typeof originalRef === 'object') {
        originalRef.current = node
      }
    }
  }, [setAnchorEl, children])

  return React.cloneElement(children, {
    ...children.props,
    ref: refCallback,
  } as any)
}

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor }
