import * as React from "react"
import { TextField, TextFieldProps } from "@mui/material"
import { styled } from "@mui/material/styles"

// Create a styled TextField that matches the original styling
const StyledTextField = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    minHeight: '36px', // h-9 equivalent
    fontSize: '0.875rem', // text-sm
    backgroundColor: 'transparent',
    '& fieldset': {
      borderRadius: '6px', // rounded-md
    },
    '&:hover fieldset': {
      borderColor: theme.palette.primary.main,
    },
    '&.Mui-focused fieldset': {
      borderColor: theme.palette.primary.main,
      borderWidth: '1px',
    },
    '&.Mui-disabled': {
      opacity: 0.5,
      cursor: 'not-allowed',
    },
  },
  '& .MuiInputBase-input': {
    padding: '8px 12px', // px-3 py-1 equivalent
    '&::placeholder': {
      color: theme.palette.text.secondary,
      opacity: 1,
    },
  },
}))

// File input styled component
const StyledFileInput = styled('input')(({ theme }) => ({
  display: 'block',
  width: '100%',
  padding: '8px 12px',
  fontSize: '0.875rem',
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: '6px',
  backgroundColor: 'transparent',
  color: theme.palette.text.primary,
  '&:focus': {
    outline: 'none',
    borderColor: theme.palette.primary.main,
  },
  '&:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
}))

interface InputProps extends Omit<React.ComponentProps<"input">, 'size'> {
  className?: string
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    // For file inputs, use native input since MUI doesn't handle file inputs well
    if (type === "file") {
      return (
        <StyledFileInput
          ref={ref}
          type="file"
          className={className}
          {...props}
        />
      )
    }

    // Map native input props to MUI TextField props
    const {
      value,
      onChange,
      placeholder,
      disabled,
      id,
      name,
      autoComplete,
      autoFocus,
      defaultValue,
      min,
      max,
      step,
      accept,
      multiple,
      required,
      pattern,
      minLength,
      maxLength,
      ...otherProps
    } = props

    const textFieldProps: TextFieldProps = {
      type,
      variant: "outlined",
      size: "small",
      fullWidth: true,
      className,
      inputRef: ref,
      value,
      onChange,
      placeholder,
      disabled,
      id,
      name,
      autoComplete,
      autoFocus,
      defaultValue,
      required,
      inputProps: {
        min,
        max,
        step,
        accept,
        multiple,
        pattern,
        minLength,
        maxLength,
        ...otherProps,
      },
    }

    return <StyledTextField {...textFieldProps} />
  }
)

Input.displayName = "Input"

export { Input }
