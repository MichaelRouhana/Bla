"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import PushSetup from "@/components/PushSetup";
import { useSession } from "next-auth/react";
import { Scan } from "@prisma/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import axios from "axios";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleArrowLeft,
  CircleArrowRight,
  Loader2,
  Plus,
  StopCircle,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { IconRefresh } from "@tabler/icons-react";
import Link from "next/link";
import { BACKEND_URL } from "@/lib/config";
import socket from "@/lib/socket";
import ScanLogs from "@/components/ScanLogs";
import { Progress } from "@/components/ui/progress";

export default function Page() {
  const [storeUrl, setStoreUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();
  const [scans, setScans] = useState<Scan[]>([]);
  const [expandedScanId, setExpandedScanId] = useState<string | null>(null);
  const scansRef = useRef<Scan[]>([]);
  scansRef.current = scans;

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [liveDurations, setLiveDurations] = useState<Record<string, number>>(
    {}
  );
  const [restartingScanId, setRestartingScanId] = useState<string | null>(null);
  const pageSize = 5;

  const paginatedData = scans.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const totalPages = Math.ceil(scans.length / pageSize);

  const dialogTriggerRef = useRef<HTMLButtonElement>(null);

  const handleStartScan = async (url?: string) => {
    const finalUrl = normalizeUrl(url || storeUrl);
    console.log(finalUrl);
    if (!finalUrl) return;

    setLoading(true);

    try {
      const creditRes = await fetch("/api/credits/deduct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: session?.user.id, amount: 1 }),
      });

      if (!creditRes.ok) {
        const error = await creditRes.json();
        toast.error(error?.error || "Insufficient credits");
        return;
      }

      const res = await fetch(`${BACKEND_URL}/start-scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: finalUrl,
          user_id: session?.user.id, // Replace with real user ID
        }),
      });

      if (res.ok) {
        toast.success("Scan Started");
        setStoreUrl("");
        setRestartingScanId(null);
        if (!url) dialogTriggerRef.current?.click();
      } else {
        toast.error("Failed to start scan");
      }
    } catch {
      toast.error(
        "Failed to reach backend, contact support if this issue persists"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!session?.user?.id) return;

    socket.emit("join", { userId: session.user.id }); // join user-specific room

    socket.on("scan:status", (data) => {
      const normalizedId = data._id.toString?.() ?? data.id;

      setScans((prev) => {
        const existing = prev.find((s) => s.id === normalizedId);

        if (existing) {
          return prev.map((scan) =>
            scan.id === normalizedId
              ? {
                  ...scan,
                  status: data.status,
                  completedAt: data.completedAt
                    ? new Date(data.completedAt)
                    : scan.completedAt,
                  brokenLinkErrors:
                    data.brokenLinkErrors ?? scan.brokenLinkErrors,
                  totalChecked: data.totalChecked ?? scan.totalChecked,
                  totalCrawled: data.totalCrawled ?? scan.totalCrawled,
                  pagesFound: data.pagesFound ?? scan.pagesFound,
                  createdAt: data.createdAt
                    ? new Date(data.createdAt)
                    : scan.createdAt,
                }
              : scan
          );
        } else {
          return [
            {
              ...data,
              id: normalizedId, // 👈 this is crucial
            },
            ...prev,
          ];
        }
      });
    });

    return () => {
      socket.off("scan:status");
    };
  }, [session?.user.id]);

  useEffect(() => {
    if (session?.user.id)
      axios
        .get(`/api/scans/${session.user.id}`)
        .then((res) => setScans(res.data));
  }, [session?.user.id]);

  useEffect(() => {
    const interval = setInterval(() => {
      const updated: Record<string, number> = {};
      for (const scan of scansRef.current) {
        if (scan.status === "running" && scan.createdAt) {
          const startedAt = new Date(scan.createdAt).getTime();
          const now = Date.now();
          updated[scan.id] = Math.floor((now - startedAt) / 1000);
        }
      }
      setLiveDurations(updated);
    }, 1000);

    return () => clearInterval(interval);
  }, []); // <- run ONCE, do not depend on scans

  function getPaginationRange(
    current: number,
    total: number
  ): (number | string)[] {
    const delta = 2; // number of pages around the current one
    const range: (number | string)[] = [];
    const rangeWithDots: (number | string)[] = [];

    for (let i = 1; i <= total; i++) {
      if (
        i === 1 ||
        i === total ||
        (i >= current - delta && i <= current + delta)
      ) {
        range.push(i);
      }
    }

    let prev: number | null = null;
    for (const i of range) {
      if (prev !== null && typeof i === "number" && i - prev > 1) {
        rangeWithDots.push("...");
      }
      rangeWithDots.push(i);
      if (typeof i === "number") prev = i;
    }

    return rangeWithDots;
  }

  return (
    <div>
      <PushSetup />
      <div className="overflow-x-auto">
        <Table className="w-full table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-12" />
              <TableHead className="max-w-[250px]">Store Name</TableHead>
              <TableHead className="max-w-[150px]">URL</TableHead>
              <TableHead>Scans</TableHead>
              <TableHead>Scan Status</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Links</TableHead>
              <TableHead>Pages</TableHead>
              <TableHead>Result</TableHead>
              <TableHead>Errors</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={11}
                  className="text-center py-10 text-muted-foreground"
                >
                  No scans yet. Click the + button below to start your first
                  scan.
                </TableCell>
              </TableRow>
            ) : (
              paginatedData
                .sort(
                  (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime()
                )
                .map((scan) => (
                  <Fragment key={scan.id}>
                    <TableRow
                      key={scan.id}
                      className={`${
                        scan.status === "running"
                          ? "animate-glow bg-background"
                          : ""
                      } transition-all rounded-md`}
                      onClick={() =>
                        setExpandedScanId(
                          scan.id === expandedScanId ? null : scan.id
                        )
                      }
                    >
                      <TableCell className="w-12">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="hover:bg-transparent"
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedScanId(
                              scan.id === expandedScanId ? null : scan.id
                            );
                          }}
                        >
                          {expandedScanId === scan.id ? (
                            <ChevronUp className="w-4 h-4 hover:bg-transparent" />
                          ) : (
                            <ChevronDown className="w-4 h-4 hover:bg-transparent" />
                          )}
                        </Button>
                      </TableCell>
                      <TableCell className="whitespace-normal break-all max-w-[250px]">
                        <Link href={scan.storeUrl} target="_blank">
                          {scan.storeName}
                        </Link>
                      </TableCell>
                      <TableCell className="whitespace-normal break-all max-w-[150px]">
                        <Link href={scan.storeUrl} target="_blank">
                          {scan.storeUrl}
                        </Link>
                      </TableCell>
                      <TableCell>{scan.scans}</TableCell>
                      <TableCell>
                        {scan.status === "running" ? (
                          <div className="flex items-center text-primary justify-center">
                            <Loader2 className="h-5 w-5 animate-spin" />
                          </div>
                        ) : scan.status === "queued" ? (
                          <div className="flex items-center gap-2 text-yellow-500 justify-center">
                            <Loader2 className="h-5 w-5 animate-spin" />
                          </div>
                        ) : scan.status === "completed" ? (
                          <div className="flex items-center gap-2 justify-center text-green-600 dark:text-green-400">
                            <CheckCircle2 className="h-5 w-5" />
                          </div>
                        ) : scan.status === "stopped" ? (
                          <div className="flex items-center gap-2 text-destructive justify-center">
                            <XCircle className="h-5 w-5" />
                          </div>
                        ) : scan.status === "cancelled" ? (
                          <div className="flex items-center gap-2 text-destructive justify-center">
                            <XCircle className="h-5 w-5" />
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        {(scan.status === "completed" ||
                          scan.status === "stopped") &&
                        scan.completedAt
                          ? (() => {
                              const durationMs =
                                new Date(scan.completedAt).getTime() -
                                new Date(scan.createdAt).getTime();
                              const totalSeconds = Math.floor(
                                durationMs / 1000
                              );
                              const hours = Math.floor(totalSeconds / 3600);
                              const minutes = Math.floor(
                                (totalSeconds % 3600) / 60
                              );
                              const seconds = totalSeconds % 60;
                              const formattedHours =
                                hours > 0 ? `${hours}h` : "";
                              const formattedMinutes =
                                minutes > 0 ? `${minutes}m` : "";
                              const formattedSeconds = `${String(
                                seconds
                              ).padStart(2, "0")}s`;
                              return `${formattedHours}${formattedMinutes}${formattedSeconds}`;
                            })()
                          : scan.status === "running"
                          ? (() => {
                              const totalSeconds = liveDurations[scan.id] || 0;
                              const hours = Math.floor(totalSeconds / 3600);
                              const minutes = Math.floor(
                                (totalSeconds % 3600) / 60
                              );
                              const seconds = totalSeconds % 60;
                              const formattedHours =
                                hours > 0 ? `${hours}h` : "";
                              const formattedMinutes =
                                minutes > 0 ? `${minutes}m` : "";
                              const formattedSeconds = `${String(
                                seconds
                              ).padStart(2, "0")}s`;
                              return `${formattedHours}${formattedMinutes}${formattedSeconds}`;
                            })()
                          : scan.status === "cancelled"
                          ? `0s`
                          : "⏳"}
                      </TableCell>
                      <TableCell>{scan.totalChecked || "-"}</TableCell>
                      <TableCell>
                        {scan.totalCrawled || "-"}/{scan.pagesFound || "-"}
                      </TableCell>
                      <TableCell>
                        {scan.status === "running" ? (
                          <div className="flex items-center text-primary justify-center">
                            <Loader2 className="h-5 w-5 animate-spin" />
                          </div>
                        ) : (
                          <>
                            {scan.brokenLinkErrors +
                              (scan.externalLinksFound || 0) >
                            0 ? (
                              <div className="flex items-center gap-2 text-destructive justify-center">
                                <XCircle className="h-5 w-5" />
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 justify-center text-green-600 dark:text-green-400">
                                <CheckCircle2 className="h-5 w-5" />
                              </div>
                            )}
                          </>
                        )}
                      </TableCell>
                      <TableCell>
                        {scan.brokenLinkErrors +
                          (scan.externalLinksFound as number)}
                      </TableCell>
                      <TableCell>
                        {scan.status === "running" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="hover:!bg-transparent"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                await fetch(
                                  `${BACKEND_URL}/stop-scan/${scan.id}`,
                                  { method: "POST" }
                                );
                                toast.success("Scan stopping...");
                              } catch {
                                toast.error("Failed to stop scan");
                              }
                            }}
                          >
                            <StopCircle className="text-destructive !h-6 !w-6" />
                          </Button>
                        ) : scan.status === "queued" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="hover:!bg-transparent"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                await fetch(
                                  `${BACKEND_URL}/cancel-scan/${scan.id}`,
                                  { method: "POST" }
                                );
                                toast.success("Scan cancelled.");
                              } catch {
                                toast.error("Failed to cancel scan");
                              }
                            }}
                          >
                            <XCircle className="text-destructive !h-6 !w-6" />
                          </Button>
                        ) : (
                          <Button
                            variant={"ghost"}
                            className="hover:!bg-transparent"
                            onClick={async (e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              setRestartingScanId(scan.id);
                              await handleStartScan(scan.storeUrl);
                            }}
                          >
                            <IconRefresh className="text-primary !h-6 !w-6" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                    {expandedScanId === scan.id && (
                      <>
                        {scan.status === "running" && (
                          <TableRow>
                            <TableCell colSpan={11}>
                              <div className="mb-2 space-y-2 px-4">
                                <p className="text-sm font-medium text-muted-foreground">
                                  Scanning in progress...
                                </p>
                                <Progress
                                  value={
                                    scan.pagesFound &&
                                    scan.pagesFound > 0 &&
                                    scan.totalCrawled != null
                                      ? Math.min(
                                          (scan.totalCrawled /
                                            scan.pagesFound) *
                                            100,
                                          100
                                        )
                                      : undefined
                                  }
                                  className="h-2 bg-white/10 [&>div]:bg-primary"
                                />
                                <div className="text-xs text-muted-foreground text-right">
                                  {scan.pagesFound &&
                                  scan.pagesFound > 0 &&
                                  scan.totalCrawled != null
                                    ? `${scan.totalCrawled} / ${
                                        scan.pagesFound
                                      } pages (${Math.min(
                                        Math.round(
                                          (scan.totalCrawled /
                                            scan.pagesFound) *
                                            100
                                        ),
                                        100
                                      )}%)`
                                    : "Discovering pages..."}
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                        <TableRow>
                          <TableCell colSpan={11} className="w-full">
                            <ScanLogs scanId={scan.id} />
                          </TableCell>
                        </TableRow>
                      </>
                    )}
                  </Fragment>
                ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center items-center mt-6 gap-2 flex-wrap">
          <Button
            variant="ghost"
            className="p-0 flex items-center justify-center hover:!bg-transparent"
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
          >
            <CircleArrowLeft
              className={`${!(currentPage === 1) && "text-primary"} !h-8 !w-8`}
            />
          </Button>

          {getPaginationRange(currentPage, totalPages).map((page, idx) =>
            typeof page === "number" ? (
              <Button
                key={idx}
                variant={page === currentPage ? "default" : "outline"}
                size="sm"
                onClick={() => setCurrentPage(page)}
                className="w-10"
              >
                {page}
              </Button>
            ) : (
              <span key={idx} className="px-2 text-muted-foreground">
                {page}
              </span>
            )
          )}

          <Button
            variant="ghost"
            className="p-0 flex items-center justify-center hover:!bg-transparent"
            onClick={() =>
              setCurrentPage((prev) => Math.min(prev + 1, totalPages))
            }
            disabled={currentPage === totalPages}
          >
            <CircleArrowRight
              className={`${
                !(currentPage === totalPages) && "text-primary"
              } !h-8 !w-8`}
            />
          </Button>
        </div>
      )}

      <Dialog>
        <div className="relative mt-6 flex justify-start">
          <DialogTrigger asChild>
            <Button
              ref={dialogTriggerRef}
              className="rounded-full h-12 w-12 p-0 shadow-md"
              variant="default"
            >
              <Plus className="h-6 w-6" />
            </Button>
          </DialogTrigger>
        </div>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start a new scan</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="storeUrl">Shopify Store URL</Label>
              <Input
                id="storeUrl"
                placeholder="https://example.myshopify.com"
                value={storeUrl}
                onChange={(e) => setStoreUrl(e.target.value)}
              />
            </div>
            <Button
              onClick={() => handleStartScan()}
              disabled={loading}
              className="w-full"
            >
              {loading ? "Starting..." : "Start Scan"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!restartingScanId}
        onOpenChange={() => setRestartingScanId(null)}
      >
        <DialogContent className="flex flex-col items-center justify-center gap-4">
          <VisuallyHidden>
            <DialogTitle>Restarting Scan</DialogTitle>
          </VisuallyHidden>
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-center text-sm">
            Restarting scan for {storeUrl}...
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function normalizeUrl(url: string): string {
  let normalized = url.trim();

  // Add https:// if missing
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = "https://" + normalized;
  }

  // Add www. if missing and domain doesn't already have subdomain
  try {
    const urlObj = new URL(normalized);
    if (
      !urlObj.hostname.startsWith("www.") &&
      urlObj.hostname.split(".").length === 2 // e.g., example.com
    ) {
      urlObj.hostname = "www." + urlObj.hostname;
      normalized = urlObj.toString();
    }
  } catch {
    console.warn("Invalid URL:", url);
  }

  return normalized;
}
