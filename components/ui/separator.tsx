"use client"

import * as React from "react"
import { Divider } from "@mui/material"

interface SeparatorProps {
  className?: string
  orientation?: "horizontal" | "vertical"
  decorative?: boolean
  [key: string]: any
}

function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  ...props
}: SeparatorProps) {
  return (
    <Divider
      orientation={orientation}
      className={className}
      role={decorative ? "presentation" : undefined}
      aria-hidden={decorative}
      {...props}
    />
  )
}

export { Separator }
