import * as React from "react"
import {
  Card as MuiCard,
  CardContent as MuiCardContent,
  CardActions as MuiCardActions,
  Typography,
  Box,
  SxProps,
  Theme,
} from "@mui/material"

interface BaseCardProps {
  className?: string
  sx?: SxProps<Theme>
  children?: React.ReactNode
}

function Card({ className, children, sx, ...props }: BaseCardProps & Omit<React.ComponentProps<"div">, "className">) {
  return (
    <MuiCard
      data-slot="card"
      variant="outlined"
      className={className} // Preserve className for container queries and other CSS classes
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 3, // 24px spacing between sections
        borderRadius: 3, // rounded-xl equivalent
        boxShadow: 1, // shadow-sm equivalent
        py: 3, // py-6 equivalent (24px)
        ...sx,
      }}
      {...props}
    >
      {children}
    </MuiCard>
  )
}

function CardHeader({ className, children, sx, ...props }: BaseCardProps & Omit<React.ComponentProps<"div">, "className">) {
  const hasAction = React.Children.toArray(children).some(
    (child) => React.isValidElement(child) && (child as any).props?.['data-slot'] === 'card-action'
  )

  return (
    <Box
      data-slot="card-header"
      className={className} // Preserve className for custom styling
      sx={{
        display: "grid",
        gridTemplateRows: hasAction ? "auto auto" : "auto",
        gridTemplateColumns: hasAction ? "1fr auto" : "1fr",
        alignItems: "start",
        gap: 1.5, // gap-1.5 equivalent (12px)
        px: 3, // px-6 equivalent (24px)
        "& .border-b": {
          pb: 3, // pb-6 equivalent when border-b class is present
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </Box>
  )
}

function CardTitle({ className, children, sx, ...props }: BaseCardProps & Omit<React.ComponentProps<"div">, "className">) {
  return (
    <Typography
      data-slot="card-title"
      variant="h6"
      component="div"
      className={className} // Preserve className for custom styling like flex layouts
      sx={{
        fontWeight: 600, // font-semibold equivalent
        lineHeight: 1, // leading-none equivalent
        gridColumn: 1,
        gridRow: 1,
        ...sx,
      }}
      {...props}
    >
      {children}
    </Typography>
  )
}

function CardDescription({ className, children, sx, ...props }: BaseCardProps & Omit<React.ComponentProps<"div">, "className">) {
  return (
    <Typography
      data-slot="card-description"
      variant="body2"
      component="div"
      className={className} // Preserve className for custom styling
      sx={{
        color: "text.secondary", // text-muted-foreground equivalent
        gridColumn: 1,
        gridRow: 2,
        ...sx,
      }}
      {...props}
    >
      {children}
    </Typography>
  )
}

function CardAction({ className, children, sx, ...props }: BaseCardProps & Omit<React.ComponentProps<"div">, "className">) {
  return (
    <Box
      data-slot="card-action"
      className={className} // Preserve className for custom styling
      sx={{
        gridColumn: 2,
        gridRow: "1 / span 2", // row-span-2 row-start-1 equivalent
        alignSelf: "start", // self-start equivalent
        justifySelf: "end", // justify-self-end equivalent
        ...sx,
      }}
      {...props}
    >
      {children}
    </Box>
  )
}

function CardContent({ className, children, sx, ...props }: BaseCardProps & Omit<React.ComponentProps<"div">, "className">) {
  return (
    <MuiCardContent
      data-slot="card-content"
      className={className} // Preserve className for responsive overrides
      sx={{
        px: 3, // px-6 equivalent (24px) - can be overridden by className
        py: 0, // Remove default MUI CardContent padding
        "&:last-child": {
          pb: 0, // Remove default MUI CardContent bottom padding
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </MuiCardContent>
  )
}

function CardFooter({ className, children, sx, ...props }: BaseCardProps & Omit<React.ComponentProps<"div">, "className">) {
  return (
    <MuiCardActions
      data-slot="card-footer"
      className={className} // Preserve className for custom styling
      sx={{
        display: "flex",
        alignItems: "center",
        px: 3, // px-6 equivalent (24px)
        py: 0,
        "&.border-t": {
          pt: 3, // pt-6 equivalent when border-t class is present
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </MuiCardActions>
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
