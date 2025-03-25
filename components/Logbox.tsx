"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CopyIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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

function getBadgeColor(status: LogEntry["status"]) {
  switch (status) {
    case "Error":
      return "destructive";
    case "Pass":
      return "default";
    case "Info":
    default:
      return "secondary";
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
    <Accordion type="multiple" className="space-y-4">
      {logs.map((log) => (
        <AccordionItem
          key={log.id}
          value={log.id}
          className="border rounded-lg"
        >
          <AccordionTrigger className="px-4 py-3 hover:bg-muted text-left text-sm hover:cursor-pointer">
            <div className="flex items-center justify-between w-full gap-4">
              <div className="flex flex-col">
                <span className="text-primary text-lg">{log.title}</span>
                <span className="text-xs text-muted-foreground ml-2 mt-1">
                  {log.timestamp}
                </span>
              </div>
              <Badge variant={getBadgeColor(log.status)}>{log.status}</Badge>
            </div>
          </AccordionTrigger>
          <AccordionContent className="p-0">
            <Card className="rounded-t-none border-t-0">
              <CardContent className="bg-background text-white text-sm p-4 whitespace-pre-wrap relative">
                <Button
                  size="sm"
                  variant="outline"
                  className="absolute top-2 right-2"
                  onClick={() => handleCopy(log)}
                >
                  <CopyIcon className="h-3 w-3 mr-1" />
                  {copiedLogId === log.id ? "Copied" : "Copy"}
                </Button>
                {log.output}
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
