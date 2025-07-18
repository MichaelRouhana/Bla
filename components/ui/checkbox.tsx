"use client"

import * as React from "react"
import { Checkbox as MuiCheckbox } from "@mui/material"
import { Check } from "@mui/icons-material"

interface CheckboxProps {
  className?: string
  checked?: boolean
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void
  disabled?: boolean
  [key: string]: any
}

function Checkbox({
  className,
  checked,
  onChange,
  disabled,
  ...props
}: CheckboxProps) {
  return (
    <MuiCheckbox
      checked={checked}
      onChange={onChange}
      disabled={disabled}
      checkedIcon={<Check />}
      className={className}
      sx={{
        padding: 0,
        width: 16,
        height: 16,
        borderRadius: 1,
        '& .MuiSvgIcon-root': {
          fontSize: 14,
        },
        '&:not(.Mui-checked)': {
          color: 'grey.400',
        },
        '&.Mui-checked': {
          color: 'primary.main',
        },
        '&:hover': {
          backgroundColor: 'transparent',
        },
        '&.Mui-focusVisible': {
          outline: '3px solid',
          outlineColor: (theme) => `${theme.palette.primary.main}50`,
          outlineOffset: 1,
        },
        '&.Mui-disabled': {
          opacity: 0.5,
          cursor: 'not-allowed',
        },
      }}
      {...props}
    />
  )
}

export { Checkbox }
