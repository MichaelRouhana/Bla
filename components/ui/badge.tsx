import * as React from "react";
import { Chip, ChipProps } from "@mui/material";

type BadgeVariant = "default" | "secondary" | "destructive" | "outline" | "warning";

interface BadgeProps extends Omit<ChipProps, 'variant' | 'color' | 'children'> {
  variant?: BadgeVariant;
  children?: React.ReactNode;
}

function Badge({
  variant = "default",
  children,
  sx,
  ...props
}: BadgeProps) {
  // Extract icon from children if present
  const childrenArray = React.Children.toArray(children);
  const iconChild = childrenArray.find(child => 
    React.isValidElement(child) && 
    typeof child.type === 'function' && 
    child.type.name?.includes('Icon')
  );
  const textContent = childrenArray.filter(child => child !== iconChild).join('');

  // Map our variants to MUI props
  const getChipProps = (variant: BadgeVariant) => {
    switch (variant) {
      case "default":
        return {
          color: "primary" as const,
          variant: "filled" as const,
        };
      case "secondary":
        return {
          color: "default" as const,
          variant: "filled" as const,
        };
      case "destructive":
        return {
          color: "error" as const,
          variant: "filled" as const,
        };
      case "outline":
        return {
          color: "default" as const,
          variant: "outlined" as const,
        };
      case "warning":
        return {
          color: "warning" as const,
          variant: "filled" as const,
        };
      default:
        return {
          color: "primary" as const,
          variant: "filled" as const,
        };
    }
  };

  const chipProps = getChipProps(variant);

  return (
    <Chip
      {...chipProps}
      icon={iconChild as React.ReactElement}
      label={textContent}
      size="small"
      sx={{
        height: 'auto',
        minHeight: '20px',
        fontSize: '0.75rem',
        fontWeight: 500,
        '& .MuiChip-label': {
          paddingX: 1,
          paddingY: 0.25,
        },
        '& .MuiChip-icon': {
          fontSize: '0.75rem',
          marginLeft: 0.5,
        },
        ...sx,
      }}
      {...props}
    />
  );
}

export { Badge };
export type { BadgeProps };
