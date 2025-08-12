// app/scans/page.tsx
"use client";

import React, {
  Fragment,
  useEffect,
  useRef,
  useState,
  ChangeEvent,
} from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import axios from "axios";
import socket from "@/lib/socket";
import { BACKEND_URL } from "@/lib/config";
import PushSetup from "@/components/PushSetup";
import ScanLogs from "@/components/ScanLogs";
import { useHeaderValue } from "@/context/HeaderValueContext";
import { Feature, Scan } from "@prisma/client";
import { toast } from "@/components/ui/sonner";
import LowCreditsAlert from "@/components/LowCreditsAlert";

import {
  Box,
  IconButton,
  TextField,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  CircularProgress,
  Typography,
  Paper,
  Button,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import ChevronUpIcon from "@mui/icons-material/KeyboardArrowUp";
import ChevronDownIcon from "@mui/icons-material/KeyboardArrowDown";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";

interface ScanWithCount extends Scan {
  _count?: {
    brokenLinks: number;
    externalLinks: number;
  };
}

export default function Page() {
  return <ScansPage />;
}

function ScansPage() {
  const { data: session, status } = useSession();
  const { value } = useHeaderValue();

  const [empersonatedUserId, setEmpersonatedUserId] = useState("");
  
  // Set empersonatedUserId when session is loaded
  useEffect(() => {
    if (status === "authenticated" && session?.user?.id) {
      setEmpersonatedUserId(session.user.id.toString());
    }
  }, [session?.user?.id, status]);
  
  // Override with header value if provided
  useEffect(() => {
    if (value) setEmpersonatedUserId(value);
  }, [value]);

  const [openDialog, setOpenDialog] = useState(false);
  const [storeUrl, setStoreUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const [scans, setScans] = useState<ScanWithCount[]>([]);
  const scansRef = useRef<ScanWithCount[]>([]);
  scansRef.current = scans;

  const [features, setFeatures] = useState<Feature[]>([]);
  const [expandedScanId, setExpandedScanId] = useState<string | null>(null);
  const [filterQuery, setFilterQuery] = useState("");
  const [restartingScanId, setRestartingScanId] = useState<string | null>(
    null
  );

  const [allScans, setAllScans] = useState(false);
  const [brokenLinks, setBrokenLinks] = useState(false);
  const [productDescription, setProductDescription] = useState(false);
  const [businessInformation, setBusinessInformation] = useState(false);

  const [joinedRooms, setJoinedRooms] = useState<string[]>([]);
  const [credits, setCredits] = useState<number | null>(null);
  const [threshold, setThreshold] = useState<number | null>(null);
  const [creditsLoading, setCreditsLoading] = useState(true);
  const dialogTriggerRef = useRef<HTMLButtonElement>(null);


  useEffect(() => {
    if (brokenLinks && productDescription && businessInformation) {
      setAllScans(true);
    } else {
      setAllScans(false);
    }
  }, [brokenLinks, productDescription, businessInformation]);


  useEffect(() => {
    // Don't fetch if session is still loading or no user ID
    if (status === "loading" || !empersonatedUserId) {
      setCreditsLoading(true);
      return;
    }
    
    if (socket) {
      socket.disconnect();
    }
    setCreditsLoading(true);
    axios.get(`/api/scans/${empersonatedUserId}`).then((r) => setScans(r.data));
    axios.get(`/api/features/${empersonatedUserId}`).then((r) =>
      setFeatures(r.data)
    );
    axios.get(`/api/user/get-by-id/${empersonatedUserId}`).then((r) => {
      setCredits(r.data.credits);
      setThreshold(r.data.lowCreditsThreshold ?? 5);
      setCreditsLoading(false);
    });
  }, [empersonatedUserId, status]);

  // Trigger low-credits notification check when credits are loaded and below threshold
  useEffect(() => {
    if (status !== "authenticated") return;
    if (credits === null || threshold === null) return;
    if (credits <= threshold) {
      axios.post('/api/notifications/check-low-credits').catch(() => {});
    }
  }, [credits, threshold, status]);

  useEffect(() => {
    if (!empersonatedUserId || !socket) return;
    socket.connect();
    socket.emit("join", { userId: empersonatedUserId });

    socket.on("scan:status", (data) => {
      const id =
        typeof data._id === "object" && data._id
          ? data._id.toString()
          : data._id || data.id;
      const createdAt = data.createdAt ? new Date(data.createdAt) : new Date();
      const completedAt = data.completedAt ? new Date(data.completedAt) : null;

      setScans((prev) => {
        const idx = prev.findIndex((s) => s.id === id);
        if (idx >= 0) {
          const updated = { ...prev[idx] };
          updated._count = {
            brokenLinks:
              data._count?.brokenLinks ?? updated._count!.brokenLinks,
            externalLinks:
              data._count?.externalLinks ?? updated._count!.externalLinks,
          };
          updated.status = data.status;
          updated.createdAt = createdAt;
          updated.completedAt = completedAt;
          updated.brokenLinkErrors =
            data.brokenLinkErrors ?? updated.brokenLinkErrors;
          updated.totalChecked =
            data.totalChecked ?? updated.totalChecked;
          updated.totalCrawled =
            data.totalCrawled ?? updated.totalCrawled;
          updated.pagesFound = data.pagesFound ?? updated.pagesFound;
          updated.scans = data.scans ?? updated.scans;
          updated.productsCount =
            data.productsCount ?? updated.productsCount;
          updated.productsErrors =
            data.productsErrors ?? updated.productsErrors;

          const copy = [...prev];
          copy[idx] = updated;
          return copy;
        } else {
          return [
            {
              ...data,
              id,
              storeName: data.storeName ?? "N/A",
              createdAt,
              completedAt,
            },
            ...prev,
          ];
        }
      });
    });

    socket.on("feature:status", (data) => {
      setFeatures((prev) => {
        const idx = prev.findIndex(
          (f) =>
            f.scanId === data.scanId &&
            f.featureName === data.featureName
        );
        const updated: Feature = {
          id: data._id,
          scanId: data.scanId,
          featureName: data.featureName,
          status: data.status,
          scans: data.scans,
          userId: data.userId,
          lastScaned: data.lastScaned,
          pagesFound: data.pagesFound,
          totalCrawled: data.totalCrawled,
          errors: data.errors,
          warnings: data.warnings,
          taskId: data.taskId,
        };
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = updated;
          return copy;
        }
        return [...prev, updated];
      });
    });

    socket.on("brokenlink:new", ({ scanId }) =>
      setScans((p) =>
        p.map((s) =>
          s.id === scanId
            ? {
                ...s,
                _count: {
                  brokenLinks: (s._count?.brokenLinks || 0) + 1,
                  externalLinks: s._count?.externalLinks ?? 0,
                },
              }
            : s
        )
      )
    );
    socket.on("externallink:new", ({ scanId }) =>
      setScans((p) =>
        p.map((s) =>
          s.id === scanId
            ? {
                ...s,
                _count: {
                  externalLinks:
                    (s._count?.externalLinks || 0) + 1,
                  brokenLinks: s._count?.brokenLinks ?? 0,
                },
              }
            : s
        )
      )
    );

    socket.on("joined-room", (room: string) =>
      setJoinedRooms((r) => (r.includes(room) ? r : [...r, room]))
    );
    socket.on("disconnect", () => setJoinedRooms([]));
    socket.on("connect", () => {
      axios.get(`/api/scans/${empersonatedUserId}`).then((r) => setScans(r.data));
      axios.get(`/api/features/${empersonatedUserId}`).then((r) =>
        setFeatures(r.data)
      );
    });

    return () => {
      if (socket) {
        socket.off("scan:status");
        socket.off("feature:status");
        socket.off("brokenlink:new");
        socket.off("externallink:new");
        socket.off("joined-room");
        socket.off("disconnect");
        socket.off("connect");
      }
    };
  }, [empersonatedUserId]);


  useEffect(() => {
    if (!socket) return;
    
    async function loop() {
      const min = 500,
        max = 1500;
      while (true) {
        if (!socket!.connected) {
          socket!.connect();
        } else {
          if (
            expandedScanId &&
            !joinedRooms.includes(`scan-${expandedScanId}`)
          ) {
            socket!.emit("join-scan", {
              room: `scan-${expandedScanId}`,
            });
            await new Promise((r) => setTimeout(r, 500));
            axios
              .get(`/api/features/${empersonatedUserId}`)
              .then((r) => setFeatures(r.data));
          }
          if (
            empersonatedUserId &&
            !joinedRooms.includes(`user-${empersonatedUserId}`)
          ) {
            socket!.emit("join", { userId: empersonatedUserId });
            await new Promise((r) => setTimeout(r, 500));
            axios
              .get(`/api/scans/${empersonatedUserId}`)
              .then((r) => setScans(r.data));
          }
          break;
        }
        await new Promise((r) =>
          setTimeout(
            r,
            min + Math.floor(Math.random() * (max - min + 1))
          )
        );
      }
    }
    loop();
  }, [expandedScanId, empersonatedUserId, joinedRooms]);

  const handleAllScansChange = (e: ChangeEvent<HTMLInputElement>) => {
    const on = e.target.checked;
    setAllScans(on);
    setBrokenLinks(on);
    setProductDescription(on);
    setBusinessInformation(on);
  };
  const handleBrokenLinkChange = (e: ChangeEvent<HTMLInputElement>) =>
    setBrokenLinks(e.target.checked);
  const handleProductDescriptionChange = (e: ChangeEvent<HTMLInputElement>) =>
    setProductDescription(e.target.checked);
  const handleBusinessInformation = (e: ChangeEvent<HTMLInputElement>) =>
    setBusinessInformation(e.target.checked);

  const handleStartScan = async (url?: string) => {
    const finalUrl = normalizeUrl(url || storeUrl);
    if (!finalUrl) return;
    setLoading(true);
    try {
      toast.message("Starting scan…");
      const res = await fetch(`${BACKEND_URL}/start-scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: finalUrl,
          user_id: empersonatedUserId,
          broken_links: brokenLinks,
          product_description: productDescription,
          business_information: businessInformation,
        }),
      });
      if (res.ok) {
        toast.success("Scan Started");
        setStoreUrl("");
        setRestartingScanId(null);
        if (!url) setOpenDialog(false);
        setScans((prev) =>
          prev.map((s) =>
            normalizeUrl(s.storeUrl) === finalUrl
              ? {
                  ...s,
                  status: "running",
                  completedAt: null,
                  totalChecked: 0,
                  totalCrawled: 0,
                  pagesFound: 0,
                  brokenLinkErrors: 0,
                  _count: { brokenLinks: 0, externalLinks: 0 },
                }
              : s
          )
        );
      } else {
        toast.error(`Failed to start scan. ${await res.text()}`);
      }
    } catch {
      toast.error("Failed to reach backend. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const filteredScans = filterQuery
    ? scans.filter((scan) =>
        scan.storeName
          ?.toLowerCase()
          .includes(filterQuery.toLowerCase())
      )
    : scans;

  return (
    <Box px={2} py={1}>
      <PushSetup />
      
             {/* Low Credits Alert */}
       {status !== "loading" && !creditsLoading && credits !== null && threshold !== null && (
         <LowCreditsAlert 
           currentCredits={credits} 
            threshold={threshold} 
           variant="banner" 
         />
       )}

      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        mb={2}
      >
        <IconButton
          ref={dialogTriggerRef}
          onClick={() => setOpenDialog(true)}
          sx={{
            width: 48,
            height: 48,
            bgcolor: "var(--primary)",
            color: "var(--primary-foreground)",
            "&:hover": { bgcolor: "var(--primary)", opacity: 0.8 },
          }}
        >
          <AddIcon sx={{ fontSize: 28 }} />
        </IconButton>

        <TextField
          placeholder="Filter by store name…"
          value={filterQuery}
          onChange={(e) => setFilterQuery(e.target.value)}
          size="small"
          sx={{
            minWidth: 240,
            "& .MuiOutlinedInput-root": {
              bgcolor: "var(--input)",
              "& fieldset": { borderColor: "var(--border)" },
              "&:hover fieldset": { borderColor: "var(--ring)" },
              "&.Mui-focused fieldset": { borderColor: "var(--ring)" },
              input: { color: "var(--foreground)" },
            },
          }}
        />
      </Box>

      {/* NEW SCAN DIALOG */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)}>
        <DialogTitle sx={{ color: "var(--foreground)", px: 2, pt: 1 }}>
          Start a new scan
          <IconButton
            onClick={() => setOpenDialog(false)}
            sx={{
              position: "absolute",
              right: 8,
              top: 8,
              color: "var(--foreground)",
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <TextField
            label="Shopify Store URL"
            placeholder="https://example.myshopify.com"
            fullWidth
            variant="outlined"
            color="primary"
            value={storeUrl}
            onChange={(e) => setStoreUrl(e.target.value)}
            sx={{
              mb: 2,
              "& .MuiInputLabel-root": { color: "var(--foreground)" },
              "& .MuiOutlinedInput-root": {
                "& fieldset": { borderColor: "var(--ring)" },
                "&:hover fieldset": { borderColor: "var(--ring)" },
                "&.Mui-focused fieldset": { borderColor: "var(--ring)" },
                input: { color: "var(--foreground)" },
              },
            }}
          />

          <FormGroup>
            <FormControlLabel
              control={
                <Checkbox
                  checked={allScans}
                  onChange={handleAllScansChange}
                  color="primary"
                />
              }
              label="All"
              sx={{ color: "var(--foreground)" }}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={brokenLinks}
                  onChange={handleBrokenLinkChange}
                  color="primary"
                />
              }
              label="Broken / External Links"
              sx={{ color: "var(--foreground)" }}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={productDescription}
                  onChange={handleProductDescriptionChange}
                  color="primary"
                />
              }
              label="Pages Text"
              sx={{ color: "var(--foreground)" }}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={businessInformation}
                  onChange={handleBusinessInformation}
                  color="primary"
                />
              }
              label="Business Info"
              sx={{ color: "var(--foreground)" }}
            />
          </FormGroup>
        </DialogContent>

        <DialogActions sx={{ px: 2, pb: 2 }}>
          <Box flexGrow={1} />
          {(brokenLinks ||
            productDescription ||
            businessInformation) && (
            <Button
              variant="contained"
              color="primary"
              onClick={() => handleStartScan()}
              disabled={loading}
            >
              {loading ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                "Start Scan"
              )}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* RESTART DIALOG */}
      <Dialog
        open={!!restartingScanId}
        onClose={() => setRestartingScanId(null)}
      >
        <DialogContent
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 2,
            p: 4,
          }}
        >
          <CircularProgress sx={{ color: "var(--primary)" }} />
          <Typography sx={{ color: "var(--foreground)" }}>
            Restarting scan for {restartingScanId}…
          </Typography>
        </DialogContent>
      </Dialog>

      {/* TABLE */}

<TableContainer component={Paper} sx={{ bgcolor: "var(--background)", boxShadow: "none" }}>
  <Table size="small" sx={{ bgcolor: "var(--background)" }}>
    <TableHead sx={{ bgcolor: "var(--background)" }}>
      <TableRow sx={{ bgcolor: "var(--background)" }}>
        <TableCell sx={{ bgcolor: "var(--background)", borderColor: "var(--border)" }} />
        {[
          "URL",
          "Scans",
          "Links",
          "Pages",
          "Products",
          "Status",
          "Links Errors",
          "Products Errors",
        ].map((h) => (
          <TableCell
            key={h}
            align={h === "URL" ? "left" : "center"}
            sx={{
              color: "var(--foreground)",
              bgcolor: "var(--background)",
              borderColor: "var(--border)",
            }}
          >
            {h}
          </TableCell>
        ))}
      </TableRow>
    </TableHead>
    <TableBody>
      {filteredScans.length === 0 ? (
        <TableRow sx={{ bgcolor: "var(--background)" }}>
          <TableCell colSpan={9} align="center" sx={{ py: 4, color: "var(--foreground)" }}>
            No scans yet. Click the + button below to start your first scan.
          </TableCell>
        </TableRow>
      ) : (
        filteredScans
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .map((scan) => (
            <Fragment key={scan.id}>
              <TableRow
                hover
                onClick={() => setExpandedScanId(scan.id === expandedScanId ? null : scan.id)}
                sx={{
                  bgcolor: "var(--background)",
                  ...(scan.status === "running"
                    ? { animation: "glow 2s ease-in-out infinite" }
                    : {}),
                }}
              >
                <TableCell sx={{ bgcolor: "var(--background)" }}>
                  <IconButton
                    size="small"
                    sx={{ color: "var(--foreground)" }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setExpandedScanId(scan.id === expandedScanId ? null : scan.id)
                    }}
                  >
                    {expandedScanId === scan.id ? <ChevronUpIcon /> : <ChevronDownIcon />}
                  </IconButton>
                </TableCell>
                <TableCell sx={{ color: "var(--foreground)", bgcolor: "var(--background)" }}>
                  <Link href={scan.storeUrl}>
                    <Typography noWrap sx={{ color: "var(--foreground)", cursor: "pointer", "&:hover": { textDecoration: "underline" } }}>
                      {scan.storeUrl}
                    </Typography>
                  </Link>
                </TableCell>
                <TableCell align="center" sx={{ color: "var(--foreground)", bgcolor: "var(--background)" }}>
                  {scan.scans}
                </TableCell>
                <TableCell align="center" sx={{ color: "var(--foreground)", bgcolor: "var(--background)" }}>
                  {scan.totalChecked}
                </TableCell>
                <TableCell align="center" sx={{ color: "var(--foreground)", bgcolor: "var(--background)" }}>
                  {scan.pagesFound}
                </TableCell>
                <TableCell align="center" sx={{ color: "var(--foreground)", bgcolor: "var(--background)" }}>
                  {scan.productsCount || 0}
                </TableCell>
                <TableCell align="center" sx={{ bgcolor: "var(--background)" }}>
                  {scan.scans <= 0 ? (
                    <Typography sx={{ color: "var(--foreground)" }}>–</Typography>
                  ) : scan.status === "running" ? (
                    <CircularProgress size={20} sx={{ color: "var(--primary)" }} />
                  ) : scan.brokenLinkErrors > 0 ? (
                    <CancelIcon sx={{ color: "var(--destructive)" }} />
                  ) : (
                    <CheckCircleIcon sx={{ color: "var(--primary)" }} />
                  )}
                </TableCell>
                <TableCell align="center" sx={{ color: "var(--foreground)", bgcolor: "var(--background)" }}>
                  {scan.brokenLinkErrors || 0}
                </TableCell>
                <TableCell align="center" sx={{ color: "var(--foreground)", bgcolor: "var(--background)" }}>
                  {scan.productsErrors || 0}
                </TableCell>
              </TableRow>
              {expandedScanId === scan.id && (
                <TableRow sx={{ bgcolor: "var(--background)" }}>
                  <TableCell colSpan={9} sx={{ p: 0, border: 0, bgcolor: "var(--background)" }}>
                    <ScanLogs
                      scan={scan}
                      scanRunning={features.some(
                        (f) => f.scanId === scan.id && f.status === "running"
                      )}
                      scanFeatures={features.filter((f) => f.scanId === scan.id)}
                    />
                  </TableCell>
                </TableRow>
              )}
            </Fragment>
          ))
      )}
    </TableBody>
  </Table>
</TableContainer>

    </Box>
  );
}


function normalizeUrl(url: string): string {
  let u = url.trim();
  if (!/^https?:\/\//i.test(u)) {
    u = "https://" + u;
  }
  try {
    const o = new URL(u);
    if (!o.hostname.startsWith("www.") && o.hostname.split(".").length === 2) {
      o.hostname = "www." + o.hostname;
      u = o.toString();
    }
  } catch {}
  return u;
}
