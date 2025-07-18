"use client"

import * as React from "react"
import {
  Dialog as MuiDialog,
  DialogTitle as MuiDialogTitle,
  DialogContent as MuiDialogContent,
  DialogActions as MuiDialogActions,
  IconButton,
  Typography,
  Box,
} from "@mui/material"
import { Close as CloseIcon } from "@mui/icons-material"

function Dialog({
  children,
  ...props
}: React.ComponentProps<typeof MuiDialog>) {
  return (
    <MuiDialog
      data-slot="dialog"
      maxWidth="sm"
      fullWidth
      {...props}
    >
      {children}
    </MuiDialog>
  )
}

function DialogTrigger({
  children,
  ...props
}: React.ComponentProps<"button">) {
  // MUI Dialog doesn't need a separate trigger component
  // This is maintained for compatibility but just renders children
  return <>{children}</>
}

function DialogPortal({
  children,
  ...props
}: { children: React.ReactNode }) {
  // MUI Dialog handles portal automatically
  // This is maintained for compatibility but just renders children
  return <>{children}</>
}

function DialogClose({
  children,
  onClick,
  sx,
  ...props
}: {
  children?: React.ReactNode;
  onClick?: () => void;
  sx?: any;
}) {
  return (
    <IconButton
      data-slot="dialog-close"
      onClick={onClick}
      sx={{
        position: 'absolute',
        top: 8,
        right: 8,
        opacity: 0.7,
        transition: 'opacity 0.2s',
        '&:hover': {
          opacity: 1,
        },
        ...sx,
      }}
    >
      {children || <CloseIcon fontSize="small" />}
    </IconButton>
  )
}

function DialogOverlay({
  ...props
}: React.ComponentProps<"div">) {
  // MUI Dialog handles overlay automatically
  // This is maintained for compatibility but renders nothing
  return null
}

function DialogContent({
  children,
  sx,
  ...props
}: React.ComponentProps<typeof MuiDialogContent> & {
  sx?: any;
}) {
  return (
    <MuiDialogContent
      data-slot="dialog-content"
      sx={{
        position: 'relative',
        padding: 3,
        minHeight: '200px',
        ...sx,
      }}
      {...props}
    >
      {children}
    </MuiDialogContent>
  )
}

function DialogHeader({ 
  children,
  sx,
  ...props 
}: React.ComponentProps<"div"> & {
  sx?: any;
}) {
  return (
    <Box
      data-slot="dialog-header"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        textAlign: { xs: 'center', sm: 'left' },
        ...sx,
      }}
      {...props}
    >
      {children}
    </Box>
  )
}

function DialogFooter({ 
  children,
  sx,
  ...props 
}: React.ComponentProps<"div"> & {
  sx?: any;
}) {
  return (
    <MuiDialogActions
      data-slot="dialog-footer"
      sx={{
        flexDirection: { xs: 'column-reverse', sm: 'row' },
        gap: 1,
        justifyContent: 'flex-end',
        ...sx,
      }}
      {...props}
    >
      {children}
    </MuiDialogActions>
  )
}

function DialogTitle({
  children,
  sx,
  ...props
}: React.ComponentProps<typeof MuiDialogTitle> & {
  sx?: any;
}) {
  return (
    <MuiDialogTitle
      data-slot="dialog-title"
      sx={{
        fontSize: '1.125rem',
        lineHeight: 1,
        fontWeight: 600,
        padding: 0,
        ...sx,
      }}
      {...props}
    >
      {children}
    </MuiDialogTitle>
  )
}

function DialogDescription({
  children,
  sx,
  ...props
}: React.ComponentProps<typeof Typography> & {
  sx?: any;
}) {
  return (
    <Typography
      data-slot="dialog-description"
      variant="body2"
      sx={{
        color: 'text.secondary',
        fontSize: '0.875rem',
        ...sx,
      }}
      {...props}
    >
      {children}
    </Typography>
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
