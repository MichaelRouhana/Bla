"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CheckCircle2,
  CircleArrowLeftIcon,
  CircleArrowRightIcon,
  Loader2,
  XCircle,
} from "lucide-react";
import { Scan, User } from "@prisma/client";
import { useDebounce } from "use-debounce";
import socket from "@/lib/socket";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { useSession } from "next-auth/react";

const PAGE_SIZE = 10;

interface FullScan extends Scan {
  user: User;
}

const ScanLogsPage = () => {
  const [scanLogs, setScanLogs] = useState<FullScan[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounce(search, 750);
  const [now, setNow] = useState<Date>(new Date());
  const { data: session } = useSession();

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000); // update every second

    return () => clearInterval(interval);
  }, []);

  function formatDuration(from: Date, to: Date) {
    if (!(from instanceof Date) || isNaN(from.getTime())) return "—";

    const diff = Math.floor((to.getTime() - from.getTime()) / 1000);
    const mins = Math.floor(diff / 60);
    const secs = diff % 60;

    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  }

  useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`/api/scan-logs`, {
          params: {
            skip: (currentPage - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
            search: debouncedSearch.trim() || undefined,
          },
        });
        setScanLogs(
          res.data.logs.map((log: FullScan) => ({
            ...log,
            createdAt: new Date(log.createdAt),
            completedAt: log.completedAt ? new Date(log.completedAt) : null,
          }))
        );

        setTotalLogs(res.data.total);
      } catch (err) {
        console.error("Failed to fetch scan logs", err);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, [currentPage, debouncedSearch]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  const normalizeScanId = (id: unknown) =>
    typeof id === "string" ? id : id?.toString();

  useEffect(() => {
    const handleReconnect = () => {
      console.log("[socket] reconnected");

      // Re-join room
      if (session?.user?.id) {
        socket.emit("join", { userId: session.user.id });
      }

      // Re-fetch latest scan logs
      axios
        .get("/api/scan-logs", {
          params: {
            skip: 0,
            take: PAGE_SIZE,
            search: debouncedSearch.trim() || undefined,
          },
        })
        .then((res) => {
          setScanLogs(
            res.data.logs.map((log: FullScan) => ({
              ...log,
              createdAt: new Date(log.createdAt),
              completedAt: log.completedAt ? new Date(log.completedAt) : null,
            }))
          );
          setTotalLogs(res.data.total);
        })
        .catch((err) => {
          console.error("Failed to refresh scan logs after reconnect", err);
        });
    };

    socket.on("reconnect", handleReconnect);
    return () => {
      socket.off("reconnect", handleReconnect);
    };
  }, [session?.user?.id, debouncedSearch]);

  useEffect(() => {
    const handleStatusUpdate = (
      updatedScan: Partial<FullScan> & { _id: string }
    ) => {
      const normalizedId = normalizeScanId(updatedScan._id);

      setScanLogs((prevLogs) => {
        const exists = prevLogs.find((scan) => scan.id === normalizedId);

        if (!exists && currentPage !== 1) return prevLogs;

        const fallbackUser: User = {
          id: "placeholder",
          name: "Loading...",
          email: "",
          emailVerified: null,
          image: null,
          hashedPassword: null,
          credits: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
          roleId: "",
        };

        if (!exists) {
          const newScan: FullScan = {
            id: normalizedId as string,
            storeUrl: updatedScan.storeUrl || "Loading...",
            storeName: updatedScan.storeName || null,
            status: updatedScan.status ?? "queued", // fallback to "queued"
            userId: updatedScan.userId ?? "placeholder",
            createdAt: updatedScan.createdAt
              ? new Date(updatedScan.createdAt)
              : new Date(),
            completedAt: updatedScan.completedAt
              ? new Date(updatedScan.completedAt)
              : null,
            scans: updatedScan.scans ?? 1,
            errorMessage: null,
            totalChecked: 0,
            totalCrawled: 0,
            pagesFound: 0,
            brokenLinkErrors: 0,
            externalLinksFound: 0,
            user: fallbackUser,
            validating: false,
            shopifyId: updatedScan.shopifyId ?? null,
            productsCount: updatedScan.productsCount ?? 0,
            productsErrors: updatedScan.productsErrors ?? 0,
          };

          return [newScan, ...prevLogs.slice(0, PAGE_SIZE - 1)];
        }

        return prevLogs.map((scan) =>
          scan.id === normalizedId
            ? {
                ...scan,
                status: updatedScan.status ?? scan.status,
                completedAt: updatedScan.completedAt
                  ? new Date(updatedScan.completedAt)
                  : scan.completedAt,
                createdAt: updatedScan.createdAt
                  ? new Date(updatedScan.createdAt)
                  : scan.createdAt,
              }
            : scan
        );
      });

      setTotalLogs((prev) => prev + 1);
    };

    socket.on("scan:status", handleStatusUpdate);
    return () => {
      socket.off("scan:status", handleStatusUpdate);
    };
  }, [currentPage]);

  const totalPages = Math.ceil(totalLogs / PAGE_SIZE);

  return (
    <div className="p-2 space-y-2">
      <div>
        <div className="flex items-center gap-2 justify-end pb-2">
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by user name..."
            className="border rounded-md px-3 py-2 text-sm w-full max-w-xs"
          />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead className="w-[40%]">Store URL</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Completed At</TableHead>
              <TableHead>Scans</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading
              ? [...Array(PAGE_SIZE)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-[90%]" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-20" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-28" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-10 ml-auto" />
                    </TableCell>
                  </TableRow>
                ))
              : scanLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      {log.user?.name || log.user?.email || "Unknown"}
                    </TableCell>
                    <TableCell className="truncate max-w-xs">
                      <Link href={log.storeUrl} target="_blank">
                        {log.storeUrl}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {log.status === "running" ? (
                        <div className="flex items-center text-primary justify-center">
                          <Loader2 className="h-5 w-5 animate-spin" />
                        </div>
                      ) : log.status === "queued" ? (
                        <div className="flex items-center gap-2 text-yellow-500 justify-center">
                          <Loader2 className="h-5 w-5 animate-spin" />
                        </div>
                      ) : log.status === "completed" ? (
                        <div className="flex items-center gap-2 justify-center text-green-600 dark:text-green-400">
                          <CheckCircle2 className="h-5 w-5" />
                        </div>
                      ) : log.status === "stopped" ? (
                        <div className="flex items-center gap-2 text-destructive justify-center">
                          <XCircle className="h-5 w-5" />
                        </div>
                      ) : log.status === "cancelled" ? (
                        <div className="flex items-center gap-2 text-destructive justify-center">
                          <XCircle className="h-5 w-5" />
                        </div>
                      ) : null}
                    </TableCell>

                    <TableCell>
                      {log.status === "running" && log.createdAt ? (
                        <span className="text-sm text-muted-foreground">
                          Running for {formatDuration(log.createdAt, now)}
                        </span>
                      ) : log.completedAt ? (
                        new Intl.DateTimeFormat("en-US", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(log.completedAt)
                      ) : (
                        "—"
                      )}
                    </TableCell>

                    <TableCell>{log.scans}</TableCell>
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex justify-between items-center pt-4">
        <Button
          variant="ghost"
          className="hover:bg-transparent focus:bg-transparent"
          disabled={currentPage === 1}
          onClick={() => setCurrentPage((p) => p - 1)}
        >
          <CircleArrowLeftIcon className="!h-8 !w-8 !text-primary" />
        </Button>
        <span className="text-sm text-muted-foreground">
          Page {currentPage} of {totalPages || 1}
        </span>
        <Button
          variant="ghost"
          className="hover:bg-transparent focus:bg-transparent"
          disabled={currentPage === totalPages || totalPages === 0}
          onClick={() => setCurrentPage((p) => p + 1)}
        >
          <CircleArrowRightIcon className="!h-8 !w-8 !text-primary" />
        </Button>
      </div>
    </div>
  );
};

export default ScanLogsPage;
