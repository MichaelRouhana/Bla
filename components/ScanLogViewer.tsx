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
import { toast } from "sonner";
import { useEffect, useState } from "react";
import axios from "axios";
import { BrokenLink, BrokenLinkOccurrence } from "@prisma/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import Link from "next/link";

type LogEntry = {
  id: string;
  title: string;
  output: string;
  customOutput?: React.ReactElement;
  status: "Pass" | "Error" | "Info";
  timestamp: string;
};

interface BrokenLinkWithOccurrences extends BrokenLink {
  occurrences: BrokenLinkOccurrence[];
}

interface Props {
  scanId: string;
  cachedBrokenLinks?: BrokenLinkWithOccurrences[];
  onCacheUpdate?: (data: BrokenLinkWithOccurrences[]) => void;
}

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

export default function ScanLogViewer({
  scanId,
  cachedBrokenLinks,
  onCacheUpdate,
}: Props) {
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);
  const [brokenLinks, setBrokenLinks] = useState<BrokenLinkWithOccurrences[]>(
    []
  );

  useEffect(() => {
    if (cachedBrokenLinks) {
      setBrokenLinks(cachedBrokenLinks);
      return;
    }

    const fetchBrokenLinks = async () => {
      try {
        const res = await axios.get(`/api/get-scan/${scanId}`);
        setBrokenLinks(res.data || []);
        onCacheUpdate?.(res.data); // bubble up to cache in parent
      } catch (err) {
        console.error("Failed to fetch broken links", err);
      }
    };

    fetchBrokenLinks();
  }, [scanId, cachedBrokenLinks, onCacheUpdate]);

  const handleCopy = (log: LogEntry) => {
    navigator.clipboard.writeText(log.output);
    toast.success("Log copied to clipboard");
    setCopiedLogId(log.id);
    setTimeout(() => setCopiedLogId(null), 2000);
  };

  // Logs for each section
  const logs: LogEntry[] = [
    {
      id: "broken",
      title: "Broken Links",
      output:
        brokenLinks.length > 0
          ? brokenLinks
              .map(
                (b) =>
                  `• [${b.errorCode}] ${b.brokenUrl} — found on "${
                    b.occurrences && b.occurrences.length
                  } pages"`
              )
              .join("\n")
          : "✅ No broken links found.",
      customOutput:
        brokenLinks.length > 0 ? (
          <div className="space-y-4">
            {brokenLinks.map((b, i) => (
              <div
                key={i}
                className="flex items-center flex-wrap gap-2 text-xs font-mono text-muted-foreground"
              >
                <Badge
                  variant="destructive"
                  className="text-[10px] py-0.5 px-1"
                >
                  {b.errorCode}
                </Badge>

                <span className="text-white break-all text-sm">
                  {b.brokenUrl}
                </span>

                <Dialog>
                  <DialogTrigger asChild>
                    <Button
                      variant="ghost"
                      className="text-sm underline underline-offset-4 text-primary h-auto p-0"
                    >
                      {b.occurrences?.length ?? 0} page
                      {b.occurrences?.length === 1 ? "" : "s"}
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Occurrences of:</DialogTitle>
                      <p className="font-mono text-xs break-all text-primary ml-2">
                        {b.brokenUrl}
                      </p>
                    </DialogHeader>
                    <ul className="mt-2 max-h-[300px] overflow-y-auto list-disc pl-5 space-y-2 text-sm">
                      {b.occurrences?.map((occ, idx) => {
                        const cleanTitle =
                          occ.pageTitle
                            ?.split(/[\|\-–—]/) // split on all known separators
                            .slice(0, -1) // remove the last part (usually the site name)
                            .join("-") // rejoin in case there are other dashes in title
                            .trim() || "Home Page"; // fallback if result is empty
                        return (
                          <li key={idx} className="break-words">
                            <Link href={occ.pageUrl}>{cleanTitle}</Link>
                          </li>
                        );
                      })}
                    </ul>
                  </DialogContent>
                </Dialog>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-green-500">✅ No broken links found.</div>
        ),

      status: brokenLinks.length > 0 ? "Error" : "Pass",
      timestamp: new Date().toLocaleString(),
    },
    {
      id: "external",
      title: "External Links",
      output: "Coming soon...",
      status: "Info",
      timestamp: new Date().toLocaleString(),
    },
    {
      id: "business",
      title: "Business Information",
      output: "Coming soon...",
      status: "Info",
      timestamp: new Date().toLocaleString(),
    },
  ];

  return (
    <Accordion type="multiple" className="space-y-4 mt-4">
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
              <CardContent className="bg-background text-white text-sm p-1 whitespace-pre-wrap relative">
                <Button
                  size="sm"
                  variant="outline"
                  className="absolute top-2 right-2"
                  onClick={() => handleCopy(log)}
                >
                  <CopyIcon className="h-3 w-3 mr-1" />
                  {copiedLogId === log.id ? "Copied" : "Copy"}
                </Button>
                {/* 🔥 Here's the fix — prioritize customOutput over raw output */}
                {log.customOutput ?? <pre>{log.output}</pre>}
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
