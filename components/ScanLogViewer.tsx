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
import { Ban, Download } from "lucide-react";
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
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

export async function exportBrokenLinksToXLSX(
  data: BrokenLinkWithOccurrences[]
) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Broken Links");

  sheet.columns = [
    { header: "Broken URL", key: "brokenUrl", width: 60 },
    { header: "Status Message", key: "statusMessage", width: 25 },
    { header: "HTTP Code", key: "errorCode", width: 12 },
    { header: "Page Title", key: "pageTitle", width: 40 },
    { header: "Page URL", key: "pageUrl", width: 60 },
  ];

  data.forEach((link) => {
    const cleanedOccurrences = link.occurrences?.length
      ? link.occurrences
      : [{} as BrokenLinkOccurrence];
    cleanedOccurrences.forEach((occ) => {
      const cleanedTitle =
        occ.pageTitle
          ?.replace(/\s+/g, " ") // collapse spaces and line breaks
          .replace(/[\|\-–—]+$/, "") // remove trailing separators
          .trim() || "Home Page";

      const row = sheet.addRow({
        brokenUrl: link.brokenUrl,
        statusMessage: getStatusMessage(link.errorCode),
        errorCode: link.errorCode,
        pageTitle: cleanedTitle,
        pageUrl: occ.pageUrl || "",
      });

      // Color the HTTP Code cell
      const code = parseInt(link.errorCode);
      const color =
        code === 404
          ? "FFEB5757" // red
          : "FFFACC15"; // yellow

      row.getCell("errorCode").fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: color },
      };
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  saveAs(new Blob([buffer]), "broken-links.xlsx");
}

type LogEntry = {
  id: string;
  title: string;
  output: string;
  customOutput?: React.ReactElement;
  status: "Pass" | "Error" | "Info" | "In Progress";
};

interface BrokenLinkWithOccurrences extends BrokenLink {
  occurrences: BrokenLinkOccurrence[];
}

interface Props {
  scanId: string;
  scanStatus?: string;
  cachedBrokenLinks?: BrokenLinkWithOccurrences[];
  onCacheUpdate?: (data: BrokenLinkWithOccurrences[]) => void;
}

function getBadgeColor(status: LogEntry["status"]) {
  switch (status) {
    case "Error":
      return "destructive";
    case "Pass":
      return "default";
    case "In Progress":
      return "secondary";
    case "Info":

    default:
      return "secondary";
  }
}

const statusCodeMessages: Record<string, string> = {
  "400": "Bad Request",
  "401": "Unauthorized",
  "403": "Forbidden",
  "404": "Not Found",
  "408": "Request Timeout",
  "429": "Too Many Requests",
  "500": "Internal Server Error",
  "502": "Bad Gateway",
  "503": "Service Unavailable",
  "504": "Gateway Timeout",

  "9876": "Missing Href",
};

function getBadgeVariant(statusCode: string | number) {
  const code =
    typeof statusCode === "string" ? parseInt(statusCode) : statusCode;
  switch (code) {
    case 404:
    case 9876:
      return "destructive";
    case 401:
    case 403:
    case 429:
    case 500:
      return "warning";
    default:
      return "secondary";
  }
}

function getStatusMessage(code: string) {
  return statusCodeMessages[code] ?? `Error ${code}`;
}

export default function ScanLogViewer({
  scanId,
  scanStatus,
  cachedBrokenLinks,
  onCacheUpdate,
}: Props) {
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

  const commonErrorCodes = ["401", "403", "404", "9876"];
  const [filteredCodes, setFilteredCodes] = useState<string[]>([
    ...commonErrorCodes,
  ]);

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
            {brokenLinks
              .filter((b) => {
                if (filteredCodes.length === 0) return true; // show all if no filter selected
                return filteredCodes.includes(b.errorCode);
              })
              .map((b, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 text-xs font-mono text-muted-foreground"
                >
                  <Badge
                    variant={getBadgeVariant(b.errorCode)}
                    className="text-[10px] py-0.5 px-1"
                  >
                    {getStatusMessage(b.errorCode)}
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
                              <Link href={occ.pageUrl} target="_blank">
                                {cleanTitle}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </DialogContent>
                  </Dialog>
                </div>
              ))}
            {filteredCodes.length > 0 &&
              brokenLinks.length > 0 &&
              brokenLinks.filter((b) => filteredCodes.includes(b.errorCode))
                .length === 0 && (
                <div className="text-sm text-muted-foreground italic flex flex-row content-center items-center gap-2">
                  <Ban className="h-4 w-4" />
                  <span>No broken links match the selected filters.</span>
                </div>
              )}
          </div>
        ) : (
          <div className="text-primary">No broken links found.</div>
        ),

      status:
        scanStatus === "running"
          ? "In Progress"
          : brokenLinks.length > 0
          ? "Error"
          : "Pass",
    },
    {
      id: "external",
      title: "External Links",
      output: "Coming soon...",
      status: "Info",
    },
    {
      id: "business",
      title: "Business Information",
      output: "Coming soon...",
      status: "Info",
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
              </div>
              <Badge variant={getBadgeColor(log.status)}>{log.status}</Badge>
            </div>
          </AccordionTrigger>
          <AccordionContent className="p-0">
            <Card className="rounded-t-none border-t-0 bg-background p-0">
              <CardContent className="bg-background text-white text-sm p-0 whitespace-pre-wrap">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-muted px-3 py-2 border-b rounded-t-md">
                  {/* Filter Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {commonErrorCodes.map((code) => {
                      const isActive = filteredCodes.includes(code);
                      return (
                        <Button
                          key={code}
                          size="sm"
                          variant={isActive ? "default" : "outline"}
                          onClick={() =>
                            setFilteredCodes((prev) =>
                              isActive
                                ? prev.filter((c) => c !== code)
                                : [...prev, code]
                            )
                          }
                          className="text-xs px-3"
                        >
                          {getStatusMessage(code)}
                        </Button>
                      );
                    })}

                    {/* Reset button if not all filters are active */}
                    {filteredCodes.length < commonErrorCodes.length && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setFilteredCodes([...commonErrorCodes])}
                        className="text-xs px-2"
                      >
                        Reset
                      </Button>
                    )}
                  </div>

                  {/* Download Button */}
                  {brokenLinks.length > 0 && scanStatus !== "running" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        if (!brokenLinks.length) {
                          toast.warning("No broken link data to export.");
                          return;
                        }
                        await exportBrokenLinksToXLSX(brokenLinks);
                      }}
                      className="text-xs"
                    >
                      <Download className="h-3 w-3 mr-1" />
                      Download XLSX
                    </Button>
                  )}
                </div>

                {/* Main log content */}
                <div className="p-3">
                  {log.customOutput ?? <pre>{log.output}</pre>}
                </div>
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
