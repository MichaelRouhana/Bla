"use client"

import * as React from "react"
import { ToggleButton } from "@mui/material"
import { SxProps, Theme } from "@mui/material/styles"

// Type definitions for the Toggle component props
interface ToggleProps {
  children?: React.ReactNode
  variant?: "default" | "outline"
  size?: "default" | "sm" | "lg"
  selected?: boolean
  onChange?: (value: boolean) => void
  disabled?: boolean
}

// Convert custom sizes to MUI equivalents
const getSizeMapping = (size: "default" | "sm" | "lg" = "default") => {
  switch (size) {
    case "sm":
      return "small" as const
    case "lg":
      return "large" as const
    case "default":
    default:
      return "medium" as const
  }
}

// Base styles to replicate the original component's appearance
const getBaseStyles = (variant: "default" | "outline", size: "default" | "sm" | "lg"): SxProps<Theme> => {
  const sizeStyles = {
    sm: {
      height: "32px",
      minWidth: "32px",
      px: 1.5,
    },
    default: {
      height: "36px",
      minWidth: "36px",
      px: 2,
    },
    lg: {
      height: "40px",
      minWidth: "40px",
      px: 2.5,
    },
  }

  return {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderRadius: "6px",
    fontSize: "0.875rem",
    fontWeight: 500,
    whiteSpace: "nowrap",
    transition: "color 0.2s, box-shadow 0.2s",
    "&:hover": {
      backgroundColor: variant === "default" ? "action.hover" : "action.hover",
      color: "text.secondary",
    },
    "&:disabled": {
      pointerEvents: "none",
      opacity: 0.5,
    },
    "&.Mui-selected": {
      backgroundColor: "action.selected",
      color: "text.primary",
    },
    "&:focus-visible": {
      outline: "none",
      borderColor: "primary.main",
      boxShadow: "0 0 0 3px rgba(59, 130, 246, 0.5)",
    },
    "& svg": {
      pointerEvents: "none",
      width: "16px",
      height: "16px",
      flexShrink: 0,
    },
    ...sizeStyles[size],
  }
}

function Toggle({
  children,
  variant = "default",
  size = "default",
  selected = false,
  onChange,
  disabled = false,
  ...props
}: ToggleProps) {
  const handleChange = (event: React.MouseEvent<HTMLElement>, value: boolean) => {
    onChange?.(value)
  }

  const baseStyles = getBaseStyles(variant, size)
  const muiSize = getSizeMapping(size)

  return (
    <ToggleButton
      value="toggle"
      selected={selected}
      onChange={handleChange}
      size={muiSize}
      disabled={disabled}
      sx={baseStyles}
      {...props}
    >
      {children}
    </ToggleButton>
  )
}

// Export the component
export { Toggle }
