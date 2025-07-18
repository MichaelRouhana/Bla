"use client"

import * as React from "react"
import { Tooltip as MuiTooltip, type TooltipProps } from "@mui/material"

interface TooltipContextType {
  delayDuration: number
  content: React.ReactNode
  sideOffset: number
  placement: TooltipProps['placement']
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

const TooltipContext = React.createContext<TooltipContextType>({
  delayDuration: 0,
  content: null,
  sideOffset: 0,
  placement: 'top'
})

const TooltipInternalContext = React.createContext<{
  setContent: (content: React.ReactNode) => void
  setSideOffset: (offset: number) => void
  setPlacement: (placement: TooltipProps['placement']) => void
}>({
  setContent: () => {},
  setSideOffset: () => {},
  setPlacement: () => {},
})

function TooltipProvider({
  delayDuration = 0,
  children,
}: {
  delayDuration?: number
  children: React.ReactNode
}) {
  const [content, setContent] = React.useState<React.ReactNode>(null)
  const [sideOffset, setSideOffset] = React.useState<number>(0)
  const [placement, setPlacement] = React.useState<TooltipProps['placement']>('top')

  const contextValue: TooltipContextType = {
    delayDuration,
    content,
    sideOffset,
    placement
  }

  const internalContextValue = {
    setContent,
    setSideOffset,
    setPlacement,
  }

  return (
    <TooltipContext.Provider value={contextValue}>
      <TooltipInternalContext.Provider value={internalContextValue}>
        {children}
      </TooltipInternalContext.Provider>
    </TooltipContext.Provider>
  )
}

function Tooltip({
  children,
  ...props
}: {
  children: React.ReactNode
} & Partial<TooltipProps>) {
  return (
    <TooltipProvider>
      {children}
    </TooltipProvider>
  )
}

function TooltipTrigger({
  children,
  ...props
}: {
  children: React.ReactElement
}) {
  const context = React.useContext(TooltipContext)
  
  return (
    <MuiTooltip
      title={context.content || ''}
      enterDelay={context.delayDuration}
      placement={context.placement}
      arrow
      slotProps={{
        tooltip: {
          sx: {
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            fontSize: '0.75rem',
            fontWeight: 400,
            padding: '6px 12px',
            borderRadius: '6px',
            maxWidth: 'fit-content',
            '& .MuiTooltip-arrow': {
              color: 'primary.main',
            },
          }
        },
        popper: {
          modifiers: [
            {
              name: 'offset',
              options: {
                offset: [0, context.sideOffset],
              },
            },
          ],
        },
      }}
      {...props}
    >
      {children}
    </MuiTooltip>
  )
}

function TooltipContent({
  className,
  sideOffset = 0,
  children,
  side = 'top',
  ...props
}: {
  className?: string
  sideOffset?: number
  children: React.ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
}) {
  const { setContent, setSideOffset, setPlacement } = React.useContext(TooltipInternalContext)
  
  // Map side prop to MUI placement
  const placementMap: Record<string, TooltipProps['placement']> = {
    top: 'top',
    right: 'right', 
    bottom: 'bottom',
    left: 'left'
  }

  React.useEffect(() => {
    setContent(children)
    setSideOffset(sideOffset)
    setPlacement(placementMap[side] || 'top')
  }, [children, sideOffset, side, setContent, setSideOffset, setPlacement])

  // This component doesn't render anything - it just sets context
  return null
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
