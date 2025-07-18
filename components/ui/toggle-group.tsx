"use client"

import * as React from "react"
import { ToggleButtonGroup as MuiToggleButtonGroup, ToggleButton as MuiToggleButton } from "@mui/material"

// Types for compatibility with existing toggleVariants
type ToggleVariant = "default" | "outline"
type ToggleSize = "default" | "sm" | "lg"

interface ToggleGroupContextType {
  variant?: ToggleVariant
  size?: ToggleSize
}

const ToggleGroupContext = React.createContext<ToggleGroupContextType>({
  size: "default",
  variant: "default",
})

interface ToggleGroupProps {
  variant?: ToggleVariant
  size?: ToggleSize
  children: React.ReactNode
  value?: string | string[]
  onChange?: (event: React.MouseEvent<HTMLElement>, newValue: string | string[]) => void
  exclusive?: boolean
  disabled?: boolean
  orientation?: "horizontal" | "vertical"
  sx?: any
  [key: string]: any
}

function ToggleGroup({
  variant = "default",
  size = "default",
  children,
  value,
  onChange,
  exclusive = false,
  disabled = false,
  orientation = "horizontal",
  sx,
  ...props
}: ToggleGroupProps) {
  // Base styling that matches the original toggle group
  const getGroupSx = () => {
    const baseSx = {
      width: 'fit-content',
      display: 'flex',
      alignItems: 'center',
      '& .MuiToggleButtonGroup-grouped': {
        margin: 0,
        border: 0,
        borderRadius: 0,
        '&:not(:first-of-type)': {
          borderLeft: variant === "outline" ? 0 : undefined,
        },
        '&:first-of-type': {
          borderTopLeftRadius: 6,
          borderBottomLeftRadius: 6,
          borderLeft: variant === "outline" ? '1px solid' : undefined,
          borderLeftColor: variant === "outline" ? 'divider' : undefined,
        },
        '&:last-of-type': {
          borderTopRightRadius: 6,
          borderBottomRightRadius: 6,
        },
      },
      ...(variant === "outline" && {
        boxShadow: 1,
      }),
    }
    
    return { ...baseSx, ...sx }
  }

  return (
    <MuiToggleButtonGroup
      value={value}
      exclusive={exclusive}
      onChange={onChange}
      disabled={disabled}
      orientation={orientation}
      sx={getGroupSx()}
      {...props}
    >
      <ToggleGroupContext.Provider value={{ variant, size }}>
        {children}
      </ToggleGroupContext.Provider>
    </MuiToggleButtonGroup>
  )
}

interface ToggleGroupItemProps {
  value: string
  children: React.ReactNode
  variant?: ToggleVariant
  size?: ToggleSize
  disabled?: boolean
  sx?: any
  [key: string]: any
}

function ToggleGroupItem({
  value,
  children,
  variant,
  size,
  disabled = false,
  sx,
  ...props
}: ToggleGroupItemProps) {
  const context = React.useContext(ToggleGroupContext)
  const finalVariant = context.variant || variant || "default"
  const finalSize = context.size || size || "default"

  // Size mappings from the original toggleVariants
  const getSizeStyles = (size: ToggleSize) => {
    switch (size) {
      case "sm":
        return {
          height: 32, // h-8
          paddingX: 1.5, // px-1.5
          minWidth: 32, // min-w-8
        }
      case "lg":
        return {
          height: 40, // h-10
          paddingX: 2.5, // px-2.5
          minWidth: 40, // min-w-10
        }
      case "default":
      default:
        return {
          height: 36, // h-9
          paddingX: 2, // px-2
          minWidth: 36, // min-w-9
        }
    }
  }

  // Variant mappings from the original toggleVariants
  const getVariantStyles = (variant: ToggleVariant) => {
    const baseStyles = {
      fontSize: "0.875rem",
      fontWeight: 500,
      textTransform: "none",
      gap: 1,
      transition: "all 0.2s ease-in-out",
      '&:hover': {
        backgroundColor: 'action.hover',
      },
      '&.Mui-selected': {
        backgroundColor: 'action.selected',
        color: 'text.primary',
        '&:hover': {
          backgroundColor: 'action.selected',
        },
      },
      '&:disabled': {
        opacity: 0.5,
        pointerEvents: 'none',
      },
      '&:focus-visible': {
        outline: '3px solid',
        outlineColor: 'primary.main',
        outlineOffset: 2,
      },
      '& svg': {
        width: 16,
        height: 16,
        flexShrink: 0,
      },
    }

    switch (variant) {
      case "outline":
        return {
          ...baseStyles,
          border: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'transparent',
          boxShadow: 1,
          '&:hover': {
            backgroundColor: 'action.hover',
          },
        }
      case "default":
      default:
        return {
          ...baseStyles,
          backgroundColor: 'transparent',
          border: 'none',
        }
    }
  }

  const getItemSx = () => {
    const sizeStyles = getSizeStyles(finalSize)
    const variantStyles = getVariantStyles(finalVariant)
    
    return {
      ...sizeStyles,
      ...variantStyles,
      minWidth: 0,
      flex: 1,
      flexShrink: 0,
      whiteSpace: 'nowrap',
      '&:focus': {
        zIndex: 10,
      },
      '&:focus-visible': {
        zIndex: 10,
      },
      ...sx,
    }
  }

  return (
    <MuiToggleButton
      value={value}
      disabled={disabled}
      sx={getItemSx()}
      {...props}
    >
      {children}
    </MuiToggleButton>
  )
}

export { ToggleGroup, ToggleGroupItem }
