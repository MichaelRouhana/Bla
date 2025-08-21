"use client";

import { Button } from "@mui/material";
import { Copy, Download, RefreshCw } from "lucide-react";
import { Box, Typography, Stack } from "@mui/material";

// Custom button variant definitions that match the original design system
const getButtonSx = (variant: string = "default", size: string = "default") => {
  const baseSx = {
    fontWeight: 500,
    fontSize: "0.875rem",
    borderRadius: "6px",
    textTransform: "none",
    transition: "all 0.2s",
    minWidth: "auto",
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
  };

  // Size-specific styles
  const sizeSx = {
    sm: {
      height: "2rem",
      gap: "0.375rem",
      paddingX: "0.75rem",
      fontSize: "0.75rem",
    },
    lg: {
      height: "2.5rem",
      paddingX: "1.5rem",
      fontSize: "1rem",
    },
    icon: {
      width: "2.25rem",
      height: "2.25rem",
      padding: 0,
      minWidth: "2.25rem",
    },
    default: {
      height: "2.25rem",
      paddingX: "1rem",
      paddingY: "0.5rem",
    },
  };

  // Variant-specific styles
  const variantSx = {
    default: {
      backgroundColor: "var(--primary)", // Use theme primary
      color: "#000",
      boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
      "&:hover": {
        backgroundColor: "#a1f082",
      },
    },
    destructive: {
      backgroundColor: "#ef4444",
      color: "#fff",
      boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
      "&:hover": {
        backgroundColor: "#dc2626",
      },
    },
    outline: {
      backgroundColor: "transparent",
      color: "#f2f2f2",
      border: "1px solid #404040",
      boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
      "&:hover": {
        backgroundColor: "#262626",
        borderColor: "#525252",
      },
    },
    secondary: {
      backgroundColor: "#262626",
      color: "#f2f2f2",
      boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
      "&:hover": {
        backgroundColor: "#404040",
      },
    },
    ghost: {
      backgroundColor: "transparent",
      color: "#f2f2f2",
      "&:hover": {
        backgroundColor: "#262626",
      },
    },
    link: {
      backgroundColor: "transparent",
      color: "var(--primary)",
      textDecoration: "underline",
      textUnderlineOffset: "4px",
      "&:hover": {
        textDecoration: "underline",
      },
    },
  };

  return {
    ...baseSx,
    ...sizeSx[size as keyof typeof sizeSx],
    ...variantSx[variant as keyof typeof variantSx],
  };
};

export default function ButtonTest() {
  return (
    <Box sx={{ p: 4, display: "flex", flexDirection: "column", gap: 3 }}>
      <Typography variant="h4" component="h2" sx={{ fontWeight: "bold" }}>
        Button Migration Test
      </Typography>
      
      {/* Test all variants */}
      <Box>
        <Typography variant="h6" component="h3" sx={{ fontWeight: "600", mb: 2 }}>
          Variants
        </Typography>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <Button sx={getButtonSx("default")}>Default</Button>
          <Button sx={getButtonSx("destructive")}>Destructive</Button>
          <Button sx={getButtonSx("outline")}>Outline</Button>
          <Button sx={getButtonSx("secondary")}>Secondary</Button>
          <Button sx={getButtonSx("ghost")}>Ghost</Button>
          <Button sx={getButtonSx("link")}>Link</Button>
        </Stack>
      </Box>

      {/* Test all sizes */}
      <Box>
        <Typography variant="h6" component="h3" sx={{ fontWeight: "600", mb: 2 }}>
          Sizes
        </Typography>
        <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
          <Button sx={getButtonSx("default", "sm")}>Small</Button>
          <Button sx={getButtonSx("default", "default")}>Default</Button>
          <Button sx={getButtonSx("default", "lg")}>Large</Button>
          <Button sx={getButtonSx("default", "icon")}>
            <Copy />
          </Button>
        </Stack>
      </Box>

      {/* Test with icons */}
      <Box>
        <Typography variant="h6" component="h3" sx={{ fontWeight: "600", mb: 2 }}>
          With Icons
        </Typography>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <Button 
            sx={getButtonSx("outline")}
            startIcon={<Download />}
          >
            Download
          </Button>
          <Button 
            sx={getButtonSx("secondary")}
            startIcon={<RefreshCw />}
          >
            Refresh
          </Button>
          <Button sx={getButtonSx("ghost", "sm")}>
            <Copy />
          </Button>
        </Stack>
      </Box>

      {/* Test real usage patterns from the codebase */}
      <Box>
        <Typography variant="h6" component="h3" sx={{ fontWeight: "600", mb: 2 }}>
          Real Usage Patterns
        </Typography>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          {/* From Combobox pattern */}
          <Button
            sx={{
              ...getButtonSx("outline"),
              width: "100%",
              maxWidth: "300px",
              justifyContent: "space-between",
            }}
                         endIcon={<Copy style={{ opacity: 0.5 }} />}
          >
            Search user
          </Button>
          
          {/* From ScanLogs pattern */}
          <Button
            sx={{
              ...getButtonSx("secondary", "sm"),
              "&:hover": {
                backgroundColor: "transparent !important",
              },
            }}
          >
            <RefreshCw style={{ color: "var(--primary)", width: "1.5rem", height: "1.5rem" }} />
          </Button>
          
          {/* From Logbox pattern */}
          <Button 
            sx={{
              ...getButtonSx("outline", "sm"),
              "& svg": {
                width: "0.75rem",
                height: "0.75rem",
                marginRight: "0.25rem",
              },
            }}
            startIcon={<Copy />}
          >
            Copy
          </Button>
        </Stack>
      </Box>

      {/* Test disabled state */}
      <Box>
        <Typography variant="h6" component="h3" sx={{ fontWeight: "600", mb: 2 }}>
          Disabled State
        </Typography>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <Button disabled sx={getButtonSx("default")}>Disabled Default</Button>
          <Button disabled sx={getButtonSx("outline")}>Disabled Outline</Button>
          <Button disabled sx={getButtonSx("secondary")}>Disabled Secondary</Button>
        </Stack>
      </Box>
    </Box>
  );
} 