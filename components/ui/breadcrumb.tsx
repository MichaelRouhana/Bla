import * as React from "react"
import { 
  Breadcrumbs as MUIBreadcrumbs,
  Link as MUILink,
  Typography,
  Box,
  SxProps,
  Theme
} from "@mui/material"
import { ChevronRight, MoreHorizontal } from "lucide-react"

interface BreadcrumbProps extends React.ComponentProps<typeof MUIBreadcrumbs> {
  sx?: SxProps<Theme>
}

function Breadcrumb({ sx, ...props }: BreadcrumbProps) {
  return (
    <nav aria-label="breadcrumb">
      <MUIBreadcrumbs
        separator={<ChevronRight size={14} />}
        sx={{
          fontSize: 14,
          color: 'text.secondary',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.5,
          ...sx
        }}
        {...props}
      />
    </nav>
  )
}

interface BreadcrumbListProps {
  className?: string
  sx?: SxProps<Theme>
  children?: React.ReactNode
}

function BreadcrumbList({ sx, children, ...props }: BreadcrumbListProps) {
  return (
    <MUIBreadcrumbs
      separator={<ChevronRight size={14} />}
      sx={{
        fontSize: 14,
        color: 'text.secondary',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        overflowWrap: 'break-word',
        ...sx
      }}
      {...props}
    >
      {children}
    </MUIBreadcrumbs>
  )
}

interface BreadcrumbItemProps {
  className?: string
  sx?: SxProps<Theme>
  children?: React.ReactNode
}

function BreadcrumbItem({ sx, children, ...props }: BreadcrumbItemProps) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.5,
        ...sx
      }}
      {...props}
    >
      {children}
    </Box>
  )
}

interface BreadcrumbLinkProps {
  asChild?: boolean
  className?: string
  sx?: SxProps<Theme>
  href?: string
  children?: React.ReactNode
  onClick?: (event: React.MouseEvent<HTMLAnchorElement, MouseEvent>) => void
}

function BreadcrumbLink({
  asChild,
  sx,
  children,
  ...props
}: BreadcrumbLinkProps) {
  if (asChild) {
    // When asChild is true, render children directly (similar to Slot behavior)
    return <>{children}</>
  }

  return (
    <MUILink
      sx={{
        transition: 'color 0.2s ease-in-out',
        '&:hover': {
          color: 'text.primary'
        },
        textDecoration: 'none',
        color: 'inherit',
        ...sx
      }}
      {...props}
    >
      {children}
    </MUILink>
  )
}

interface BreadcrumbPageProps {
  className?: string
  sx?: SxProps<Theme>
  children?: React.ReactNode
}

function BreadcrumbPage({ sx, children, ...props }: BreadcrumbPageProps) {
  return (
    <Typography
      component="span"
      sx={{
        color: 'text.primary',
        fontWeight: 'normal',
        ...sx
      }}
      {...props}
    >
      {children}
    </Typography>
  )
}

interface BreadcrumbSeparatorProps {
  children?: React.ReactNode
  className?: string
  sx?: SxProps<Theme>
}

function BreadcrumbSeparator({
  children,
  sx,
  ...props
}: BreadcrumbSeparatorProps) {
  return (
    <Box
      component="span"
      role="presentation"
      aria-hidden="true"
      sx={{
        '& svg': {
          width: '14px',
          height: '14px'
        },
        ...sx
      }}
      {...props}
    >
      {children ?? <ChevronRight size={14} />}
    </Box>
  )
}

interface BreadcrumbEllipsisProps {
  className?: string
  sx?: SxProps<Theme>
}

function BreadcrumbEllipsis({ sx, ...props }: BreadcrumbEllipsisProps) {
  return (
    <Box
      component="span"
      role="presentation"
      aria-hidden="true"
      sx={{
        display: 'flex',
        width: '36px',
        height: '36px',
        alignItems: 'center',
        justifyContent: 'center',
        ...sx
      }}
      {...props}
    >
      <MoreHorizontal size={16} />
      <Typography component="span" sx={{ position: 'absolute', left: '-9999px' }}>
        More
      </Typography>
    </Box>
  )
}

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
}
