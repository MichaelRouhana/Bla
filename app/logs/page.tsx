"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Skeleton,
  TextField,
  Box,
  Typography,
  IconButton,
  TableContainer,
  Paper,
  CircularProgress,
} from "@mui/material";
import {
  CheckCircle2,
  CircleArrowLeftIcon,
  CircleArrowRightIcon,
  XCircle,
} from "lucide-react";
import { Scan, User } from "@prisma/client";
import { useDebounce } from "use-debounce";
import socket from "@/lib/socket";
import Link from "next/link";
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
    if (!socket) return;

    const handleReconnect = () => {
      console.log("[socket] reconnected");

      // Re-join room
      if (session?.user?.id && socket) {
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
      if (socket) {
        socket.off("reconnect", handleReconnect);
      }
    };
  }, [session?.user?.id, debouncedSearch]);

  useEffect(() => {
    if (!socket) return;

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
          lowCreditsThreshold: 5,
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
      if (socket) {
        socket.off("scan:status", handleStatusUpdate);
      }
    };
  }, [currentPage]);

  const totalPages = Math.ceil(totalLogs / PAGE_SIZE);

  return (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'flex-end', pb: 2 }}>
          <TextField
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by user name..."
            variant="outlined"
            size="small"
            sx={{ 
              width: '100%', 
              maxWidth: 320,
              "& .MuiInputLabel-root": { color: "var(--foreground)" },
              "& .MuiOutlinedInput-root": {
                backgroundColor: "var(--input)",
                "& fieldset": { borderColor: "var(--border)" },
                "&:hover fieldset": { borderColor: "var(--ring)" },
                "&.Mui-focused fieldset": { borderColor: "var(--ring)" },
                "& input": { color: "var(--foreground)" },
                "& input::placeholder": { color: "var(--muted-foreground)", opacity: 0.7 },
              },
            }}
          />
        </Box>

        <TableContainer component={Paper} sx={{ backgroundColor: "var(--card)" }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ color: "var(--muted-foreground)", backgroundColor: "var(--card)" }}>User</TableCell>
                <TableCell sx={{ width: '40%', color: "var(--muted-foreground)", backgroundColor: "var(--card)" }}>Store URL</TableCell>
                <TableCell sx={{ color: "var(--muted-foreground)", backgroundColor: "var(--card)" }}>Status</TableCell>
                <TableCell sx={{ color: "var(--muted-foreground)", backgroundColor: "var(--card)" }}>Completed At</TableCell>
                <TableCell sx={{ color: "var(--muted-foreground)", backgroundColor: "var(--card)" }}>Scans</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading
                ? [...Array(PAGE_SIZE)].map((_, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <Skeleton variant="text" sx={{ height: 16, width: 96 }} />
                      </TableCell>
                      <TableCell>
                        <Skeleton variant="text" sx={{ height: 16, width: '90%' }} />
                      </TableCell>
                      <TableCell>
                        <Skeleton variant="text" sx={{ height: 16, width: 80 }} />
                      </TableCell>
                      <TableCell>
                        <Skeleton variant="text" sx={{ height: 16, width: 112 }} />
                      </TableCell>
                      <TableCell>
                        <Skeleton variant="text" sx={{ height: 16, width: 40, ml: 'auto' }} />
                      </TableCell>
                    </TableRow>
                  ))
                : scanLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell sx={{ color: "var(--foreground)", backgroundColor: "var(--card)" }}>
                        {log.user?.name || log.user?.email || "Unknown"}
                      </TableCell>
                      <TableCell sx={{ 
                        overflow: 'hidden', 
                        textOverflow: 'ellipsis', 
                        whiteSpace: 'nowrap', 
                        maxWidth: 320,
                        color: "var(--foreground)",
                        backgroundColor: "var(--card)"
                      }}>
                        <Link href={log.storeUrl} target="_blank" style={{ color: "var(--primary)" }}>
                          {log.storeUrl}
                        </Link>
                      </TableCell>
                      <TableCell sx={{ color: "var(--foreground)", backgroundColor: "var(--card)" }}>
                        {log.status === "running" ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'primary.main' }}>
                            <CircularProgress size={20} sx={{ color: 'primary.main' }} />
                          </Box>
                        ) : log.status === "queued" ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'center', color: 'warning.main' }}>
                            <CircularProgress size={20} sx={{ color: 'warning.main' }} />
                          </Box>
                        ) : log.status === "completed" ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'center', color: 'success.main' }}>
                            <CheckCircle2 style={{ height: 20, width: 20 }} />
                          </Box>
                        ) : log.status === "stopped" ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'center', color: 'error.main' }}>
                            <XCircle style={{ height: 20, width: 20 }} />
                          </Box>
                        ) : log.status === "cancelled" ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'center', color: 'error.main' }}>
                            <XCircle style={{ height: 20, width: 20 }} />
                          </Box>
                        ) : null}
                      </TableCell>

                      <TableCell sx={{ color: "var(--foreground)", backgroundColor: "var(--card)" }}>
                        {log.status === "running" && log.createdAt ? (
                          <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
                            Running for {formatDuration(log.createdAt, now)}
                          </Typography>
                        ) : log.completedAt ? (
                          new Intl.DateTimeFormat("en-US", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          }).format(log.completedAt)
                        ) : (
                          "—"
                        )}
                      </TableCell>

                      <TableCell sx={{ color: "var(--foreground)", backgroundColor: "var(--card)" }}>{log.scans}</TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 4 }}>
        <IconButton
          disabled={currentPage === 1}
          onClick={() => setCurrentPage((p) => p - 1)}
          sx={{ 
            '&:hover': { backgroundColor: 'transparent' }, 
            '&:focus': { backgroundColor: 'transparent' } 
          }}
        >
          <CircleArrowLeftIcon style={{ height: 32, width: 32, color: currentPage === 1 ? 'gray' : 'primary' }} />
        </IconButton>
        <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
          Page {currentPage} of {totalPages || 1}
        </Typography>
        <IconButton
          disabled={currentPage === totalPages || totalPages === 0}
          onClick={() => setCurrentPage((p) => p + 1)}
          sx={{ 
            '&:hover': { backgroundColor: 'transparent' }, 
            '&:focus': { backgroundColor: 'transparent' } 
          }}
        >
          <CircleArrowRightIcon style={{ height: 32, width: 32, color: (currentPage === totalPages || totalPages === 0) ? 'gray' : 'primary' }} />
        </IconButton>
      </Box>
    </Box>
  );
};

export default ScanLogsPage;
