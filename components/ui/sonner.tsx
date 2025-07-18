"use client"

import React, { createContext, useContext, useState, useCallback, ReactNode, useRef } from "react"
import { useTheme as useNextTheme } from "next-themes"
import { 
  Snackbar, 
  Alert, 
  AlertColor, 
  Slide, 
  SlideProps,
  useTheme as useMuiTheme,
  Portal 
} from "@mui/material"

// Types
interface ToastData {
  id: string
  message: string
  type: AlertColor
  duration?: number
  open: boolean
}

interface ToastContextType {
  addToast: (message: string, type: AlertColor, duration?: number) => string
  removeToast: (id: string) => void
  updateToast: (id: string, message: string, type: AlertColor) => void
}

// Slide transition component
function SlideTransition(props: SlideProps) {
  return <Slide {...props} direction="up" />
}

// Context
const ToastContext = createContext<ToastContextType | undefined>(undefined)

// Global toast reference for use outside React components
let globalToastRef: ToastContextType | null = null

// Toast Provider Component
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastData[]>([])
  const { theme = "system" } = useNextTheme()
  const muiTheme = useMuiTheme()
  const timeoutRefs = useRef<Map<string, NodeJS.Timeout>>(new Map())

  const addToast = useCallback((message: string, type: AlertColor, duration = 4000): string => {
    const id = Math.random().toString(36).substr(2, 9)
    const newToast: ToastData = { id, message, type, duration, open: true }
    
    setToasts(prev => [...prev, newToast])
    
    // Auto remove after duration (0 means no auto-dismiss)
    if (duration > 0) {
      const timeout = setTimeout(() => {
        removeToast(id)
      }, duration)
      timeoutRefs.current.set(id, timeout)
    }
    
    return id
  }, [])

  const removeToast = useCallback((id: string) => {
    // Clear any pending timeout
    const timeout = timeoutRefs.current.get(id)
    if (timeout) {
      clearTimeout(timeout)
      timeoutRefs.current.delete(id)
    }
    
    // First set the toast to closed for animation
    setToasts(prev => prev.map(toast => 
      toast.id === id ? { ...toast, open: false } : toast
    ))
    
    // Remove after animation completes
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id))
    }, 150) // MUI Slide transition duration
  }, [])

  const updateToast = useCallback((id: string, message: string, type: AlertColor) => {
    setToasts(prev => prev.map(toast =>
      toast.id === id ? { ...toast, message, type } : toast
    ))
  }, [])

  const contextValue = { addToast, removeToast, updateToast }

  // Set global reference for non-React usage
  React.useEffect(() => {
    globalToastRef = contextValue
    return () => {
      globalToastRef = null
    }
  }, [contextValue])

  // Clean up timeouts on unmount
  React.useEffect(() => {
    return () => {
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout))
      timeoutRefs.current.clear()
    }
  }, [])

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      
      {/* Render toasts in a portal */}
      <Portal>
        <div style={{ position: 'fixed', bottom: 16, right: 16, zIndex: 9999 }}>
          {toasts.map((toast, index) => (
            <div
              key={toast.id}
              style={{
                marginBottom: index > 0 ? 8 : 0,
                transform: `translateY(${-index * 4}px)`,
                transition: 'all 0.2s ease-in-out'
              }}
            >
              <Snackbar
                open={toast.open}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                TransitionComponent={SlideTransition}
                sx={{
                  position: 'static',
                  transform: 'none',
                  '& .MuiSnackbarContent-root': {
                    padding: 0,
                  }
                }}
              >
                <Alert
                  onClose={() => removeToast(toast.id)}
                  severity={toast.type}
                  variant="filled"
                  sx={{
                    minWidth: 288,
                    maxWidth: 400,
                    boxShadow: muiTheme.shadows[8],
                    '& .MuiAlert-message': {
                      fontWeight: 500,
                      fontSize: '0.875rem'
                    },
                    '& .MuiAlert-action': {
                      paddingLeft: 1
                    }
                  }}
                >
                  {toast.message}
                </Alert>
              </Snackbar>
            </div>
          ))}
        </div>
      </Portal>
    </ToastContext.Provider>
  )
}

// Hook to use toast context within React components
export const useToast = () => {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider")
  }
  return context
}

// Toast functions that work globally
const showToast = (message: string, type: AlertColor, duration?: number): string => {
  if (globalToastRef) {
    return globalToastRef.addToast(message, type, duration)
  }
  console.warn("Toast context not available. Make sure ToastProvider is mounted.")
  return ""
}

const hideToast = (id: string): void => {
  if (globalToastRef) {
    globalToastRef.removeToast(id)
  }
}

// Promise toast function
const promiseToast = async (
  promise: Promise<any>,
  messages: { 
    loading: string
    success: string 
    error: string 
  }
): Promise<any> => {
  if (!globalToastRef) {
    console.warn("Toast context not available")
    return promise
  }

  // Show loading toast (no auto-dismiss)
  const loadingId = globalToastRef.addToast(messages.loading, "info", 0)
  
  try {
    const result = await promise
    // Update to success
    globalToastRef.updateToast(loadingId, messages.success, "success")
    // Auto-dismiss success after 4 seconds
    setTimeout(() => globalToastRef?.removeToast(loadingId), 4000)
    return result
  } catch (error) {
    // Update to error
    globalToastRef.updateToast(loadingId, messages.error, "error")
    // Auto-dismiss error after 4 seconds
    setTimeout(() => globalToastRef?.removeToast(loadingId), 4000)
    throw error
  }
}

// Toast API that matches sonner exactly
export const toast = {
  success: (message: string, duration?: number): string => {
    return showToast(message, "success", duration)
  },
  
  error: (message: string, duration?: number): string => {
    return showToast(message, "error", duration)
  },
  
  warning: (message: string, duration?: number): string => {
    return showToast(message, "warning", duration)
  },
  
  info: (message: string, duration?: number): string => {
    return showToast(message, "info", duration)
  },
  
  message: (message: string, duration?: number): string => {
    return showToast(message, "info", duration)
  },
  
  promise: promiseToast,
  
  dismiss: (id: string): void => {
    hideToast(id)
  },
  
  // Additional utility methods for compatibility
  loading: (message: string): string => {
    return showToast(message, "info", 0) // No auto-dismiss for loading
  }
}

// For backward compatibility, also export individual functions
export const toastSuccess = toast.success
export const toastError = toast.error
export const toastWarning = toast.warning
export const toastInfo = toast.info
export const toastMessage = toast.message
export const toastPromise = toast.promise

// Main Toaster component for compatibility (if anyone imports it directly)
export const Toaster = () => null // Not needed since ToastProvider handles everything

// Default export for convenience
export default ToastProvider
