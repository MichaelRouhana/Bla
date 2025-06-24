"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import PushSetup from "@/components/PushSetup";
import { useSession } from "next-auth/react";
import { Feature, Scan } from "@prisma/client";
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
  Loader2,
  Plus,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { BACKEND_URL } from "@/lib/config";
import socket from "@/lib/socket";
import ScanLogs from "@/components/ScanLogs";
import '../animation.css'
import { useHeaderValue } from "@/context/HeaderValueContext";

interface ScanWithCount extends Scan {
  _count?: {
    brokenLinks: number;
    externalLinks: number;
  };
}

export default function Page() {
  const [storeUrl, setStoreUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();
  const [scans, setScans] = useState<ScanWithCount[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [expandedScanId, setExpandedScanId] = useState<string | null>(null);
  const scansRef = useRef<ScanWithCount[]>([]);
  scansRef.current = scans;
  const [filterQuery, setFilterQuery] = useState("");
  const [restartingScanId, setRestartingScanId] = useState<string | null>(null);

  const [allScans, setAllScans] = useState(false);
  const [brokenLinks, setBrokenLinks] = useState(false);
  const [productDescription, setProductDescription] = useState(false);
  const [businessInformation, setBusinessInformation] = useState(false);
    
  const dialogTriggerRef = useRef<HTMLButtonElement>(null);

  const [joinedRooms, setJoinedRooms] = useState<string[]>([]);
  const [useless, setUseless] = useState(true);

  const [empersonatedUserId, setEmpersonatedUserId] = useState<string>(session?.user.id.toString() || "");
  const {value} = useHeaderValue();


  const handleAllScansChange = function (
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    if (e.target.checked === true) {
      setAllScans(true);
      setBrokenLinks(true);
      setProductDescription(true);
      setBusinessInformation(true);
    } else {
      setAllScans(false);
      setBrokenLinks(false);
      setProductDescription(false);
      setBusinessInformation(false);
    }
  };

  const handleBrokenLinkChange = function (
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    if (e.target.checked === true) {
      setBrokenLinks(true);
    } else {
      setBrokenLinks(false);
    }
  };

  const handleProductDescriptionChange = function (
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    if (e.target.checked === true) {
      setProductDescription(true);
    } else {
      setProductDescription(false);
    }
  };

  const handleBusinessInformation = function (
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    if (e.target.checked === true) {
      setBusinessInformation(true);
    } else {
      setBusinessInformation(false);
    }
  };
  

// checked={businessInformation}
    // onChange={handleBusinessInformation}]


  // useEffect(() => {
  //   setEmpersonatedUserId(session?.user.id.toString() || "");
  // }, [session?.user.id])

  // useEffect(() => {
  //   console.log("Empersonated userId : " + empersonatedUserId)
  // }, [empersonatedUserId])


  useEffect(() => {
    setEmpersonatedUserId(value);
  }, [value])


  useEffect(() => {
    function updateAllScans() {
      if (brokenLinks === true && productDescription === true && businessInformation === true) {
        if (allScans === false) {
          setAllScans(true);
        }
      } else {
        if (allScans === true) {
          setAllScans(false);
        }
      }
    }

    updateAllScans();
  }, [brokenLinks, productDescription,businessInformation, allScans]);

  const handleStartScan = async (url?: string) => {
    const finalUrl = normalizeUrl(url || storeUrl);
    console.log(finalUrl);
    if (!finalUrl) return;

    setLoading(true);

    try {
      toast.message("Starting scan...");
      const res = await fetch(`${BACKEND_URL}/start-scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: finalUrl,
          user_id: empersonatedUserId,
          broken_links: brokenLinks ? true : false,
          product_description: productDescription ? true : false,
          business_information: businessInformation ? true : false,
          // business_information: businessInformation ? true : false,
        }),
      });

      if (res.ok) {
        toast.success("Scan Started");
        setStoreUrl("");
        setScans((prev) =>
          prev.map((scan) =>
            normalizeUrl(scan.storeUrl) === finalUrl
              ? {
                  ...scan,
                  status: "running",
                  completedAt: null,
                  totalChecked: 0,
                  totalCrawled: 0,
                  pagesFound: 0,
                  brokenLinkErrors: 0,
                  _count: {
                    brokenLinks: 0,
                    externalLinks: 0,
                  },
                }
              : scan
          )
        );
        setRestartingScanId(null);
        if (!url) dialogTriggerRef.current?.click();
      } else {
        toast.error(`Failed to start scan. ${res.text}`);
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

    async function alwaysReconnect(){
      const min = 500, max = 1500;
      let i = 0;

      while(true){

        try{
          if (!socket.connected) {
            socket.connect();
          }
          else{

            if(expandedScanId && expandedScanId !== null){
              if(!joinedRooms.includes(`scan-${expandedScanId}`)){
                console.log(`Reconnecting111...    joined rooms : ${JSON.stringify(joinedRooms)}`)
                socket.emit("join-scan", { room: `scan-${expandedScanId}` });

                await new Promise(resolve => setTimeout(resolve, 500));
          
                try{
                  axios.get(`/api/features/${empersonatedUserId}`).then((res) => {
                    setFeatures(res.data);
                  })
                }
                catch{}

                setUseless(!useless);
              }
            }

            if(empersonatedUserId && empersonatedUserId !== null){
              if(!joinedRooms.includes(`user-${empersonatedUserId}`)){
                console.log(`Reconnecting222...    joined rooms : ${JSON.stringify(joinedRooms)}`)
                socket.emit("join", { userId: empersonatedUserId });

                await new Promise(resolve => setTimeout(resolve, 500));

                try{
                  axios.get(`/api/scans/${empersonatedUserId}`).then((res) => {
                    setScans(res.data);
                  });
                }
                catch{}

                setUseless(!useless);
              }
            }


            break;
          }
        }
        catch{}

        i = min + Math.floor(Math.random() * (max - min + 1));
        await new Promise(resolve => setTimeout(resolve, i));
        
      }
    }

    alwaysReconnect();

  }, [empersonatedUserId, expandedScanId, joinedRooms, useless]);



  useEffect(() => {
    if (!empersonatedUserId) return;

    socket.emit("join", { userId: empersonatedUserId }); // join user-specific room

    socket.on("scan:status", (data) => {
      const normalizedId =
        typeof data._id === "object" && data._id !== null
          ? data._id.toString()
          : data._id || data.id;

      const createdAt = data.createdAt ? new Date(data.createdAt) : new Date();
      const completedAt = data.completedAt
        ? new Date(data.completedAt)
        : undefined;

      setScans((prev) => {
        const exists = prev.some((scan) => scan.id === normalizedId);
        if (exists) {
          return prev.map((scan) =>
            scan.id === normalizedId
              ? {
                  ...scan,
                  storeName: data.storeName ?? scan.storeName,
                  _count: {
                    brokenLinks:
                      data._count?.brokenLinks ?? scan._count?.brokenLinks,
                    externalLinks:
                      data._count?.externalLinks ?? scan._count?.externalLinks,
                  },
                  status: data.status,
                  completedAt: completedAt ?? scan.completedAt,
                  createdAt: createdAt,
                  brokenLinkErrors:
                    data.brokenLinkErrors ?? scan.brokenLinkErrors,
                  totalChecked: data.totalChecked ?? scan.totalChecked,
                  totalCrawled: data.totalCrawled ?? scan.totalCrawled,
                  pagesFound: data.pagesFound ?? scan.pagesFound,
                  validating: data.validating ?? scan.validating,
                  shopifyId: data.shopifyId ?? scan.shopifyId,
                  productsErrors: data.productsErrors ?? scan.productsErrors,
                  productsCount: data.productsCount ?? scan.productsCount,
                  scans: data.scans ?? scan.scans,
                }
              : scan
          );
        } else {
          return [
            {
              ...data,
              id: normalizedId,
              createdAt,
              completedAt,
              storeName: "N/A",
            },
            ...prev,
          ];
        }
      });
    });

    //REGION CS-Code
    socket.on("feature:status", (data) => {
      setFeatures((prev) => {
        const newArr: Feature[] = [];
        let found = false;
        for (let i = 0; i < prev.length; i++) {
          if (
            prev[i].scanId === data.scanId &&
            prev[i].featureName === data.featureName
          ) {
            found = true;

            const newFeatures: Feature = {
              id: data._id,
              status: data.status,
              scanId: data.scanId,
              scans: data.scans,
              userId: data.userId,
              featureName: data.featureName,
              lastScaned: data.lastScaned,
              pagesFound: data.pagesFound,
              totalCrawled: data.totalCrawled,
              errors: data.errors,
              warnings: data.warnings,
              taskId: data.taskId,
            };

            newArr.push(newFeatures);
          } else {
            newArr.push(prev[i]);
          }
        }

        if (found === false) {
          const newFeatures: Feature = {
            id: data._id,
            status: data.status,
            scanId: data.scanId,
            scans: data.scans,
            userId: data.userId,
            featureName: data.featureName,
            lastScaned: data.lastScaned,
            pagesFound: data.pagesFound,
            totalCrawled: data.totalCrawled,
            errors: data.errors,
            warnings: data.warnings,
            taskId: data.taskid,
          };
          newArr.push(newFeatures);
        }

        return newArr;
      });
    });
    //ENDREGION

    socket.on("joined-room", (data) => {
        setJoinedRooms((prev) => {
          if(prev.includes(data)){
            return prev;
          }
          else{
            return [...prev, data];
          }
        }
      )
    })

    socket.on("disconnect", () => {
      setJoinedRooms([]);
    })

    const handleNewBrokenLink = (link: { scanId: string }) => {
      setScans((prev) =>
        prev.map((scan) =>
          scan.id === link.scanId
            ? {
                ...scan,
                _count: {
                  brokenLinks: (scan._count?.brokenLinks || 0) + 1,
                  externalLinks: scan._count?.externalLinks ?? 0,
                },
              }
            : scan
        )
      );
    };

    const handleNewExternalLink = (link: { scanId: string }) => {
      setScans((prev) =>
        prev.map((scan) =>
          scan.id === link.scanId
            ? {
                ...scan,
                _count: {
                  externalLinks: (scan._count?.externalLinks || 0) + 1,
                  brokenLinks: scan._count?.brokenLinks ?? 0,
                },
              }
            : scan
        )
      );
    };

    const handleReconnect = () => {
      console.log("Socket reconnected, syncing scans and features...");

      try{
        axios.get(`/api/scans/${empersonatedUserId}`).then((res) => {
          setScans(res.data);
        });
      }
      catch{}

      try{
        axios.get(`/api/features/${empersonatedUserId}`).then((res) => {
          setFeatures(res.data);
        })
      }
      catch{}
    };

    socket.on("brokenlink:new", handleNewBrokenLink);
    socket.on("externallink:new", handleNewExternalLink);
    socket.on("connect", handleReconnect);

    return () => {
      socket.off("scan:status");
      socket.off("brokenlink:new", handleNewBrokenLink);
      socket.off("externallink:new", handleNewExternalLink);
      socket.off("connect", handleReconnect);
    };
  }, [empersonatedUserId]);

  useEffect(() => {
    if (empersonatedUserId) {
      socket.disconnect();
      axios
        .get(`/api/scans/${empersonatedUserId}`)
        .then((res) => setScans(res.data));

      axios.get(`/api/features/${empersonatedUserId}`).then((res) => {
        setFeatures(res.data);
      });
    }
  }, [empersonatedUserId]);

  {
    /*useEffect(() => {
    const interval = setInterval(() => {
      const updated: Record<string, number> = {};
      for (const scan of scansRef.current) {
        if (scan.status === "running" && scan.createdAt) {
          const startedAt = new Date(scan.createdAt).getTime();
          const now = Date.now();
          updated[scan.id] = Math.floor((now - startedAt) / 1000);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);*/
  } // <- run ONCE, do not depend on scans

  return (
    <div>
      <PushSetup />
      <div className="overflow-x-auto">
        <Dialog>
          <div className="relative mt-2 mb-4 flex justify-between flex-wrap items-center gap-2 mx-6">
            <div className="flex items-center gap-2">
              <DialogTrigger asChild>
                <Button
                  ref={dialogTriggerRef}
                  className="rounded-full h-12 w-12 p-0 shadow-md"
                  variant="default"
                >
                  <Plus className="!h-8 !w-8" />
                </Button>
              </DialogTrigger>
              
            </div>

            {/* {session?.user.permissions.includes("user:delete") && 
              <label>View as <Empersonate onChange={(userId: string) => setEmpersonatedUserId(userId)} valuee={empersonatedUserId} /></label>  
            } */}

            <Input
              placeholder="Filter by store name..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="w-64"
            />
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
                <div>
                  <label>
                    <input
                      type="checkbox"
                      value="BrokenExternalLinks"
                      id="AllScans"
                      checked={allScans}
                      onChange={handleAllScansChange}
                    />
                    &nbsp;&nbsp;All
                  </label>
                </div>
                <div>
                  <label>
                    <input
                      type="checkbox"
                      value="BrokenExternalLinks"
                      id="BELinks"
                      checked={brokenLinks}
                      onChange={handleBrokenLinkChange}
                    />
                    &nbsp;&nbsp;Broken / External Links
                  </label>
                </div>
                <div>
                  <label>
                    <input
                      type="checkbox"
                      value="BrokenExternalLinks"
                      id="ProductDescription"
                      checked={productDescription}
                      onChange={handleProductDescriptionChange}
                    />
                    &nbsp;&nbsp;Pages Text
                  </label>
                </div>
                <div>
                  <label>
                    <input
                      type="checkbox"
                      value="BusinessInformation"
                      id="BusinessInfo"
                      checked={businessInformation}
                      onChange={handleBusinessInformation}
                    />
                    &nbsp;&nbsp;Business Info
                  </label>
                </div>
              </div>
              {brokenLinks === true || productDescription === true || businessInformation === true ? (
                <Button
                  onClick={() => handleStartScan()}
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? "Starting..." : "Start Scan"}
                </Button>
              ) : (
                <></>
              )}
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
              Restarting scan for {restartingScanId}...
            </p>
          </DialogContent>
        </Dialog>
        <Table className="w-full table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[48px]" />
              {/* <TableHead className="w-[220px]">Store Name</TableHead> */}
              <TableHead className="w-[180px]" style={{ textAlign: "left" }}>
                URL
              </TableHead>
              <TableHead className="w-[60px]">Scans</TableHead>
              {/* <TableHead className="w-[60px]">Status</TableHead> */}
              {/* <TableHead className="w-[80px]">Duration</TableHead> */}
              <TableHead className="w-[60px]">Links</TableHead>
              <TableHead className="w-[80px]">Pages</TableHead>
              <TableHead className="w-[60px]">Products</TableHead>
              <TableHead className="w-[60px]">Status</TableHead>
              <TableHead className="w-[60px]">Links Errors</TableHead>
              {/* <TableHead className="w-[180px]">Date</TableHead> */}
              <TableHead className="w-[60px]">Products Errors</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {scans.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={12}
                  className="text-center py-10 text-muted-foreground"
                  style={{ textAlign: "center" }}
                >
                  No scans yet. Click the + button below to start your first
                  scan.
                </TableCell>
              </TableRow>
            ) : filterQuery && filterQuery.length > 0 ? (
              scans
                .filter((scan) =>
                  scan.storeName
                    ?.toLowerCase()
                    .includes(filterQuery.toLowerCase())
                )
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
                      <TableCell
                        className="w-12"
                        style={{ textAlign: "center" }}
                      >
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
                      {/* <TableCell className="whitespace-normal break-all max-w-[250px]">
                        <Link href={scan.storeUrl} target="_blank">
                          {scan.storeName}
                        </Link>
                      </TableCell> */}
                      <TableCell className="whitespace-normal break-all max-w-[150px]">
                        <Link href={scan.storeUrl} target="_blank">
                          {scan.storeUrl}
                        </Link>
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.scans}
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.totalChecked}
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.pagesFound}
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.productsCount || 0}
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.scans <= 0 ? (
                          <div>-</div>
                        ) : scan.status === "running" ? (
                          <div className="flex items-center text-primary justify-center">
                            <Loader2 className="h-5 w-5 animate-spin" />
                          </div>
                        ) : (
                          <>
                            {scan.brokenLinkErrors > 0 ? (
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
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.brokenLinkErrors || 0}
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.productsErrors || 0}
                      </TableCell>
                      {/* <TableCell>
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
                      </TableCell> */}
                      {/* <TableCell>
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
                      </TableCell> */}
                      {/* <TableCell>{scan.totalChecked || "-"}</TableCell> */}
                      {/* <TableCell>
                        {scan.totalCrawled || "-"}/{scan.pagesFound || "-"}
                      </TableCell>
                      <TableCell>
                        {scan.status === "running" ||
                        scan.status === "queued" ? (
                          <div className="flex items-center text-primary justify-center">
                            <Loader2 className="h-5 w-5 animate-spin" />
                          </div>
                        ) : (
                          <>
                            {(scan._count?.brokenLinks || 0) +
                              (scan._count?.externalLinks || 0) >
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
                        {(scan._count?.brokenLinks || 0) +
                          (scan._count?.externalLinks || 0)}
                      </TableCell>
                      <TableCell className="max-w-[150px]">
                        {new Date(scan.createdAt).toLocaleString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                          hour12: false,
                        })}
                      </TableCell> */}
                      {/* <TableCell>
                        {scan.status === "running" ? (
                          <Button
                            size="sm"
                            variant="secondary"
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
                            variant="secondary"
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
                            variant={"secondary"}
                            className="hover:!bg-transparent"
                            onClick={async (e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              setRestartingScanId(scan.storeUrl);
                              await handleStartScan(scan.storeUrl);
                            }}
                          >
                            <IconRefresh className="text-primary !h-6 !w-6" />
                          </Button>
                        )}
                      </TableCell> */}
                    </TableRow>
                    {expandedScanId === scan.id ? (
                      <>
                        {/* {scan.status === "running" && (
                          <TableRow>
                            <TableCell colSpan={12}>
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
                        )} */}
                        <TableRow>
                          <TableCell colSpan={9} className="w-full">
                            <ScanLogs
                              scan={scan}
                              scanRunning={Array.from(features.values()).some((feature) => {return feature.scanId == scan.id && feature.status == "running"})}
                              scanFeatures={features.filter(
                                (feature) => feature.scanId === scan.id
                              )}
                              empersonatedUserId={empersonatedUserId}
                            />
                          </TableCell>
                        </TableRow>
                      </>
                    ) : null}
                  </Fragment>
                ))
            ) : (
              
              scans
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
                      <TableCell
                        className="w-12"
                        style={{ textAlign: "center" }}
                      >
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
                      {/* <TableCell className="whitespace-normal break-all max-w-[250px]">
                        <Link href={scan.storeUrl} target="_blank">
                          {scan.storeName}
                        </Link>
                      </TableCell> */}
                      <TableCell className="whitespace-normal break-all max-w-[150px]">
                        <a href={scan.storeUrl} target="_blank">
                          {scan.storeUrl}
                        </a>
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.scans}
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.totalChecked}
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.pagesFound}
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.productsCount || 0}
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.scans <= 0 ? (
                          <div>-</div>
                        ) : scan.status === "running" ? (
                          <div className="flex items-center text-primary justify-center">
                            <Loader2 className="h-5 w-5 animate-spin" />
                          </div>
                        ) : (
                          <>
                            {scan.brokenLinkErrors > 0 ? (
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
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.brokenLinkErrors || 0}
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        {scan.productsErrors || 0}
                      </TableCell>
                    </TableRow>
                    {expandedScanId === scan.id ? (
                      <>
                        <TableRow>
                          <TableCell colSpan={9} className="w-full">
                            <ScanLogs
                              scan={scan}
                              scanRunning={Array.from(features.values()).some((feature) => {return feature.scanId == scan.id && feature.status == "running"})}
                              scanFeatures={features.filter(
                                (feature) => feature.scanId === scan.id
                              )}
                              empersonatedUserId={empersonatedUserId}
                            />
                          </TableCell>
                        </TableRow>
                      </>
                    ) : null}
                  </Fragment>
                ))
            )}
          </TableBody>
        </Table>
      </div>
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
