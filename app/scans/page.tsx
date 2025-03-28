"use client";

import { Fragment, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import PushSetup from "@/components/PushSetup";
import { useSession } from "next-auth/react";
import { BrokenLink, BrokenLinkOccurrence, Scan } from "@prisma/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import axios from "axios";
import ScanLogViewer from "@/components/ScanLogViewer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  CircleArrowLeft,
  CircleArrowRight,
  Plus,
  StopCircle,
} from "lucide-react";
import { toast } from "sonner";
import { IconRefresh } from "@tabler/icons-react";
import Link from "next/link";

interface BrokenLinkWithOccurrences extends BrokenLink {
  occurrences: BrokenLinkOccurrence[];
}

export default function Page() {
  const [storeUrl, setStoreUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();
  const [scans, setScans] = useState<Scan[]>([]);
  const [expandedScanId, setExpandedScanId] = useState<string | null>(null);
  const [logCache, setLogCache] = useState<
    Record<string, BrokenLinkWithOccurrences[]>
  >({});

  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 5;

  const paginatedData = scans.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const totalPages = Math.ceil(scans.length / pageSize);

  const handleStartScan = async (url?: string) => {
    const finalUrl = url || storeUrl;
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

      await fetch("/api/scans/delete-by-url", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeUrl: finalUrl, userId: session?.user.id }),
      });

      const existingRunningScan = scans.find(
        (scan) => scan.storeUrl === finalUrl && scan.status === "running"
      );

      if (existingRunningScan) {
        // Stop the running scan first
        try {
          await fetch(
            `https://gmc-compliance-backend-677020874095.europe-west3.run.app/stop-scan/${existingRunningScan.id}`,
            {
              method: "POST",
            }
          );
          toast.info("Existing scan found. Stopping and restarting...");
          // Wait a second to give the backend time to stop it
          await new Promise((r) => setTimeout(r, 1000));
        } catch {
          toast.error("Failed to stop existing scan");
          return;
        }
      }

      const res = await fetch(
        "https://gmc-compliance-backend-677020874095.europe-west3.run.app/start-scan",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            store_url: finalUrl,
            user_id: session?.user.id, // Replace with real user ID
          }),
        }
      );

      if (res.ok) {
        toast.success("Scan Started");
        setStoreUrl("");
        axios
          .get(`/api/scans/${session?.user.id}`)
          .then((res) => setScans(res.data));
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
    if (session?.user.id)
      axios
        .get(`/api/scans/${session.user.id}`)
        .then((res) => setScans(res.data));
  }, [session?.user.id]);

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
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Store Name</TableHead>
            <TableHead>URL</TableHead>
            <TableHead>Scans</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Started</TableHead>
            <TableHead>Completed</TableHead>
            <TableHead>Links</TableHead>
            <TableHead>Errors</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedData.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={9}
                className="text-center py-10 text-muted-foreground"
              >
                No scans yet. Click the + button below to start your first scan.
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
                    onClick={() =>
                      setExpandedScanId(
                        scan.id === expandedScanId ? null : scan.id
                      )
                    }
                  >
                    <TableCell>
                      <Link href={scan.storeUrl}>{scan.storeName}</Link>
                    </TableCell>
                    <TableCell>
                      <Link href={scan.storeUrl}>{scan.storeUrl}</Link>
                    </TableCell>
                    <TableCell>{scan.scans}</TableCell>
                    <TableCell>{scan.status}</TableCell>
                    <TableCell>
                      {new Date(scan.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {scan.status === "completed" && scan.completedAt
                        ? new Date(scan.completedAt).toLocaleString()
                        : "⏳ In Progress"}
                    </TableCell>
                    <TableCell>{scan.totalChecked || "-"}</TableCell>
                    <TableCell>{scan.brokenLinkErrors}</TableCell>
                    <TableCell>
                      {scan.status === "running" ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="hover:!bg-transparent"
                          onClick={async (e) => {
                            e.stopPropagation(); // prevent row toggle
                            try {
                              await fetch(
                                `https://gmc-compliance-backend-677020874095.europe-west3.run.app/stop-scan/${scan.id}`,
                                {
                                  method: "POST",
                                }
                              );
                              toast.success("Scan stopping...");
                              await new Promise((r) => setTimeout(r, 3000));

                              // 🔁 Fetch the updated scans list here
                              const res = await axios.get(
                                `/api/scans/${session?.user.id}`
                              );
                              setScans(res.data);
                            } catch {
                              toast.error("Failed to stop scan");
                            }
                          }}
                        >
                          <StopCircle className="text-destructive !h-6 !w-6" />
                        </Button>
                      ) : (
                        <Button
                          variant={"ghost"}
                          className="hover:!bg-transparent"
                          onClick={async (e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            await handleStartScan(scan.storeUrl);
                          }}
                        >
                          <IconRefresh className="text-primary !h-6 !w-6" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                  {expandedScanId === scan.id && (
                    <TableRow>
                      <TableCell colSpan={9}>
                        <ScanLogViewer
                          scanId={scan.id}
                          cachedBrokenLinks={logCache[scan.id]}
                          onCacheUpdate={(data) =>
                            setLogCache((prev) => ({
                              ...prev,
                              [scan.id]: data,
                            }))
                          }
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              ))
          )}
        </TableBody>
      </Table>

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
    </div>
  );
}
