"use client"

import * as React from "react"
import { Avatar as MuiAvatar } from "@mui/material"

interface AvatarContextType {
  src?: string
  alt?: string
  fallback?: React.ReactNode
}

const AvatarContext = React.createContext<{
  value: AvatarContextType
  setValue: (value: Partial<AvatarContextType>) => void
} | null>(null)

function Avatar({
  className,
  children,
  sx,
  ...props
}: React.ComponentProps<typeof MuiAvatar> & { className?: string }) {
  const [avatarData, setAvatarData] = React.useState<AvatarContextType>({})
  
  const setValue = React.useCallback((value: Partial<AvatarContextType>) => {
    setAvatarData(prev => ({ ...prev, ...value }))
  }, [])

  // Convert size-8 (32px) and other Tailwind classes to MUI sx
  const sxStyles = {
    width: 32,
    height: 32,
    flexShrink: 0,
    position: "relative",
    display: "flex",
    overflow: "hidden",
    borderRadius: "50%",
    ...(sx as object),
  }

  return (
    <AvatarContext.Provider value={{ value: avatarData, setValue }}>
      {children}
      <MuiAvatar
        src={avatarData.src}
        alt={avatarData.alt}
        sx={sxStyles}
        {...props}
      >
        {avatarData.fallback}
      </MuiAvatar>
    </AvatarContext.Provider>
  )
}

function AvatarImage({
  className,
  src,
  alt,
  ...props
}: { className?: string; src?: string; alt?: string }) {
  const context = React.useContext(AvatarContext)
  
  React.useEffect(() => {
    if (context) {
      context.setValue({ src, alt })
    }
  }, [src, alt, context])

  return null // This component doesn't render anything itself
}

function AvatarFallback({
  className,
  children,
  ...props
}: { className?: string; children?: React.ReactNode }) {
  const context = React.useContext(AvatarContext)
  
  React.useEffect(() => {
    if (context) {
      context.setValue({ fallback: children })
    }
  }, [children, context])

  return null // This component doesn't render anything itself
}

export { Avatar, AvatarImage, AvatarFallback }
