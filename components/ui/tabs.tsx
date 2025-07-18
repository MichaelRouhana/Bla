"use client"

import * as React from "react"
import { Tabs as MuiTabs, Tab as MuiTab, Box } from "@mui/material"

// Context for managing tab state
interface TabsContextValue {
  value: string
  onValueChange: (value: string) => void
}

const TabsContext = React.createContext<TabsContextValue | undefined>(undefined)

function useTabsContext() {
  const context = React.useContext(TabsContext)
  if (!context) {
    throw new Error("Tabs components must be used within a Tabs component")
  }
  return context
}

interface TabsProps {
  defaultValue?: string
  value?: string
  onValueChange?: (value: string) => void
  orientation?: "horizontal" | "vertical"
  children: React.ReactNode
}

function Tabs({
  defaultValue,
  value: controlledValue,
  onValueChange,
  orientation = "horizontal",
  children,
  ...props
}: TabsProps) {
  const [internalValue, setInternalValue] = React.useState(defaultValue || "")
  
  const value = controlledValue !== undefined ? controlledValue : internalValue
  const setValue = React.useCallback((newValue: string) => {
    if (controlledValue === undefined) {
      setInternalValue(newValue)
    }
    onValueChange?.(newValue)
  }, [controlledValue, onValueChange])

  const contextValue = React.useMemo(() => ({
    value,
    onValueChange: setValue
  }), [value, setValue])

  return (
    <TabsContext.Provider value={contextValue}>
      <Box
        sx={{
          display: "flex",
          flexDirection: orientation === "vertical" ? "row" : "column",
          gap: 2
        }}
        {...props}
      >
        {children}
      </Box>
    </TabsContext.Provider>
  )
}

interface TabsListProps {
  children: React.ReactNode
  orientation?: "horizontal" | "vertical"
}

function TabsList({
  children,
  orientation = "horizontal",
  ...props
}: TabsListProps) {
  const { value, onValueChange } = useTabsContext()

  return (
    <MuiTabs
      value={value}
      onChange={(_, newValue) => onValueChange(newValue)}
      orientation={orientation}
      sx={{
        backgroundColor: "action.hover",
        borderRadius: 2,
        padding: 0.375,
        minHeight: 36,
        "& .MuiTabs-indicator": {
          display: "none"
        },
        "& .MuiTabs-flexContainer": {
          gap: 0.25
        }
      }}
      {...props}
    >
      {children}
    </MuiTabs>
  )
}

interface TabsTriggerProps {
  value: string
  children: React.ReactNode
  disabled?: boolean
}

function TabsTrigger({
  value,
  children,
  disabled,
  ...props
}: TabsTriggerProps) {
  return (
    <MuiTab
      value={value}
      label={children}
      disabled={disabled}
      sx={{
        minHeight: "calc(100% - 2px)",
        borderRadius: 1.5,
        border: "1px solid transparent",
        paddingX: 2,
        paddingY: 1,
        fontSize: "0.875rem",
        fontWeight: 500,
        textTransform: "none",
        whiteSpace: "nowrap",
        transition: "all 0.2s ease-in-out",
        color: "text.primary",
        "&.Mui-selected": {
          backgroundColor: "background.paper",
          color: "text.primary",
          boxShadow: 1
        },
        "&:hover:not(.Mui-selected)": {
          backgroundColor: "action.hover"
        },
        "&.Mui-disabled": {
          opacity: 0.5,
          pointerEvents: "none"
        },
        "& .MuiTab-wrapper": {
          flexDirection: "row",
          gap: 1.5
        }
      }}
      {...props}
    />
  )
}

interface TabsContentProps {
  value: string
  children: React.ReactNode
  forceMount?: boolean
}

function TabsContent({
  value: contentValue,
  children,
  forceMount = false,
  ...props
}: TabsContentProps) {
  const { value: activeValue } = useTabsContext()
  const isActive = activeValue === contentValue

  if (!isActive && !forceMount) {
    return null
  }

  return (
    <Box
      role="tabpanel"
      hidden={!isActive}
      sx={{
        flex: 1,
        outline: "none",
        ...(isActive && { display: "block" }),
        ...(!isActive && forceMount && { display: "none" })
      }}
      {...props}
    >
      {children}
    </Box>
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
