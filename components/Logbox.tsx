"use client";

import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Card,
  CardContent,
  Chip,
  Box,
  Typography,
  Stack,
} from "@mui/material";
import { Button } from "@/components/ui/button";
import { CopyIcon } from "lucide-react";
import { ExpandMore } from "@mui/icons-material";
import { useState } from "react";
import { toast } from "@/components/ui/sonner";

type LogEntry = {
  id: string;
  title: string;
  output: string;
  status: "Pass" | "Error" | "Info";
  timestamp: string;
};

const logs: LogEntry[] = [
  {
    id: "1",
    title: "Broken Links",
    output: `> next build
Creating an optimized production build...
Compiled successfully in 12.5s.`,
    status: "Pass",
    timestamp: "2025-03-24 14:21:05",
  },
  {
    id: "2",
    title: "External Links",
    output: `Error: Connection timeout after 10s.
at db.connect (/lib/db.ts:42)
at handler (/api/user.ts:10)`,
    status: "Error",
    timestamp: "2025-03-24 14:21:11",
  },
  {
    id: "3",
    title: "Business Information",
    output: `Installing packages...
✔ all dependencies installed in 5.2s`,
    status: "Info",
    timestamp: "2025-03-24 14:20:44",
  },
];

function getChipColor(status: LogEntry["status"]) {
  switch (status) {
    case "Error":
      return "error";
    case "Pass":
      return "success";
    case "Info":
    default:
      return "default";
  }
}

export default function LogViewer() {
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);

  const handleCopy = (log: LogEntry) => {
    navigator.clipboard.writeText(log.output);
    toast.success("Log copied to clipboard");
    setCopiedLogId(log.id);
    setTimeout(() => setCopiedLogId(null), 2000);
  };

  return (
    <Stack spacing={2}>
      {logs.map((log) => (
        <Accordion
          key={log.id}
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            "&:before": {
              display: "none",
            },
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMore />}
            sx={{
              px: 2,
              py: 1.5,
              "&:hover": {
                bgcolor: "action.hover",
              },
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
                gap: 2,
              }}
            >
              <Stack spacing={0.5}>
                <Typography
                  variant="h6"
                  sx={{
                    color: "primary.main",
                    fontSize: "1.125rem",
                  }}
                >
                  {log.title}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: "text.secondary",
                    fontSize: "0.75rem",
                    ml: 1,
                  }}
                >
                  {log.timestamp}
                </Typography>
              </Stack>
              <Chip
                label={log.status}
                color={getChipColor(log.status)}
                size="small"
              />
            </Box>
          </AccordionSummary>
          <AccordionDetails sx={{ p: 0 }}>
            <Card
              sx={{
                borderTopLeftRadius: 0,
                borderTopRightRadius: 0,
                borderTop: 0,
              }}
            >
              <CardContent
                sx={{
                  bgcolor: "background.paper",
                  color: "text.primary",
                  fontSize: "0.875rem",
                  p: 2,
                  whiteSpace: "pre-wrap",
                  position: "relative",
                  fontFamily: "monospace",
                }}
              >
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopy(log)}
                  sx={{
                    position: "absolute",
                    top: 8,
                    right: 8,
                  }}
                >
                  <CopyIcon className="h-3 w-3 mr-1" />
                  {copiedLogId === log.id ? "Copied" : "Copy"}
                </Button>
                {log.output}
              </CardContent>
            </Card>
          </AccordionDetails>
        </Accordion>
      ))}
    </Stack>
  );
}
