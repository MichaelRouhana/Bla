"use client"

import * as React from "react"
import { LinearProgress } from "@mui/material"
import { alpha } from "@mui/material/styles"

function Progress({
  className,
  value,
  ...props
}: {
  className?: string;
  value?: number;
} & Omit<React.ComponentProps<typeof LinearProgress>, 'variant'>) {
  return (
    <LinearProgress
      variant="determinate"
      value={value || 0}
      sx={{
        height: 8, // h-2 equivalent (0.5rem = 8px)
        borderRadius: 9999, // rounded-full
        width: "100%", // w-full
        backgroundColor: (theme) => alpha(theme.palette.primary.main, 0.2), // bg-primary/20
        "& .MuiLinearProgress-bar": {
          backgroundColor: (theme) => theme.palette.primary.main, // bg-primary
        },
      }}
      {...props}
    />
  )
}

export { Progress }
