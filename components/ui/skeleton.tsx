import React from "react";
import { Skeleton as MuiSkeleton, SxProps, Theme } from "@mui/material";

interface SkeletonProps {
  className?: string;
  height?: number | string;
  width?: number | string;
  sx?: SxProps<Theme>;
  [key: string]: any;
}

function Skeleton({ className, height, width, sx, ...props }: SkeletonProps) {
  // Convert common Tailwind classes to MUI sx properties
  const getSxFromClassName = (className?: string): Record<string, any> => {
    if (!className) return {};
    
    const sxProps: Record<string, any> = {};
    
    // Handle height classes
    if (className.includes("h-8")) sxProps.height = 32;
    else if (className.includes("h-10")) sxProps.height = 40;
    else if (className.includes("h-12")) sxProps.height = 48;
    else if (className.includes("h-16")) sxProps.height = 64;
    
    // Handle width classes
    if (className.includes("w-full")) sxProps.width = "100%";
    else if (className.includes("w-1/2")) sxProps.width = "50%";
    else if (className.includes("w-1/3")) sxProps.width = "33.333333%";
    else if (className.includes("w-2/3")) sxProps.width = "66.666667%";
    else if (className.includes("w-1/4")) sxProps.width = "25%";
    else if (className.includes("w-3/4")) sxProps.width = "75%";
    
    return sxProps;
  };

  const combinedSx: Record<string, any> = {
    ...getSxFromClassName(className),
    ...sx,
  };

  // Override with explicit height/width props if provided
  if (height !== undefined) combinedSx.height = height;
  if (width !== undefined) combinedSx.width = width;

  return (
    <MuiSkeleton
      variant="rounded"
      sx={combinedSx}
      {...props}
    />
  );
}

export { Skeleton };
