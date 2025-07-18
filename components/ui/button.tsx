import * as React from "react";
import { Button as MUIButton, ButtonProps as MUIButtonProps } from "@mui/material";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

// Custom variant and size types to preserve existing API
type ButtonVariant = "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
type ButtonSize = "default" | "sm" | "lg" | "icon";

interface ButtonProps extends Omit<MUIButtonProps, "variant" | "size"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "default", size = "default", asChild = false, className, children, sx, ...props }, ref) => {
    // Map custom variants to MUI variants
    const getMUIVariant = (variant: ButtonVariant): MUIButtonProps["variant"] => {
      switch (variant) {
        case "default":
          return "contained";
        case "destructive":
          return "contained";
        case "outline":
          return "outlined";
        case "secondary":
          return "outlined";
        case "ghost":
          return "text";
        case "link":
          return "text";
        default:
          return "contained";
      }
    };

    // Map custom sizes to MUI sizes
    const getMUISize = (size: ButtonSize): MUIButtonProps["size"] => {
      switch (size) {
        case "sm":
          return "small";
        case "lg":
          return "large";
        case "icon":
          return "small";
        case "default":
        default:
          return "medium";
      }
    };

    // Custom styling for variants that need special treatment
    const getCustomSx = (): MUIButtonProps["sx"] => {
      const baseSx: MUIButtonProps["sx"] = {
        // Base styles to match the original design
        fontWeight: 500,
        fontSize: "0.875rem",
        borderRadius: "6px",
        textTransform: "none",
        transition: "all 0.2s",
        "&:disabled": {
          cursor: "not-allowed",
          opacity: 0.5,
        },
        "& svg": {
          pointerEvents: "none",
          width: "1rem",
          height: "1rem",
          flexShrink: 0,
        },
        "&:focus-visible": {
          outline: "none",
          ring: "3px",
          ringColor: "hsl(var(--ring) / 0.5)",
        },
        ...sx,
      };

      // Variant-specific styles
      switch (variant) {
        case "default":
          return {
            ...baseSx,
            backgroundColor: "hsl(var(--primary))",
            color: "hsl(var(--primary-foreground))",
            boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
            "&:hover": {
              backgroundColor: "hsl(var(--primary) / 0.9)",
            },
          };
        case "destructive":
          return {
            ...baseSx,
            backgroundColor: "hsl(var(--destructive))",
            color: "hsl(var(--destructive-foreground))",
            boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
            "&:hover": {
              backgroundColor: "hsl(var(--destructive) / 0.9)",
            },
            "&:focus-visible": {
              ringColor: "hsl(var(--destructive) / 0.2)",
            },
          };
        case "outline":
          return {
            ...baseSx,
            backgroundColor: "hsl(var(--background))",
            color: "hsl(var(--foreground))",
            border: "1px solid hsl(var(--border))",
            boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
            "&:hover": {
              backgroundColor: "hsl(var(--accent))",
              color: "hsl(var(--accent-foreground))",
            },
          };
        case "secondary":
          return {
            ...baseSx,
            backgroundColor: "hsl(var(--secondary))",
            color: "hsl(var(--secondary-foreground))",
            boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
            "&:hover": {
              backgroundColor: "hsl(var(--secondary) / 0.8)",
            },
          };
        case "ghost":
          return {
            ...baseSx,
            backgroundColor: "transparent",
            "&:hover": {
              backgroundColor: "hsl(var(--accent))",
              color: "hsl(var(--accent-foreground))",
            },
          };
        case "link":
          return {
            ...baseSx,
            backgroundColor: "transparent",
            color: "hsl(var(--primary))",
            textDecoration: "underline",
            textUnderlineOffset: "4px",
            "&:hover": {
              textDecoration: "underline",
            },
          };
        default:
          return baseSx;
      }
    };

    // Size-specific styles
    const getSizeSx = (): MUIButtonProps["sx"] => {
      switch (size) {
        case "sm":
          return {
            height: "2rem",
            gap: "0.375rem",
            paddingX: "0.75rem",
            "&:has(svg)": {
              paddingX: "0.625rem",
            },
          };
        case "lg":
          return {
            height: "2.5rem",
            paddingX: "1.5rem",
            "&:has(svg)": {
              paddingX: "1rem",
            },
          };
        case "icon":
          return {
            width: "2.25rem",
            height: "2.25rem",
            padding: 0,
            minWidth: "2.25rem",
          };
        case "default":
        default:
          return {
            height: "2.25rem",
            paddingX: "1rem",
            paddingY: "0.5rem",
            "&:has(svg)": {
              paddingX: "0.75rem",
            },
          };
      }
    };

    const combinedSx = {
      ...getCustomSx(),
      ...getSizeSx(),
    };

    if (asChild) {
      return (
        <Slot
          data-slot="button"
          className={cn(className)}
          {...(props as any)}
          ref={ref}
        >
          {children}
        </Slot>
      );
    }

    return (
      <MUIButton
        ref={ref}
        variant={getMUIVariant(variant)}
        size={getMUISize(size)}
        className={cn(className)}
        sx={combinedSx}
        data-slot="button"
        {...props}
      >
        {children}
      </MUIButton>
    );
  }
);

Button.displayName = "Button";

// Keep the original export structure but remove buttonVariants since we're using MUI now
export { Button };
