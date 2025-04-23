"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BrokenLink, BrokenLinkOccurrence, Scan } from "@prisma/client";
import axios from "axios";
import { useSession } from "next-auth/react";
import socket from "@/lib/socket";
import { toast } from "sonner";
import { Copy, Download, Eye, Loader2 } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { BACKEND_URL } from "@/lib/config";

interface ScanWithCount extends Scan {
  _count?: {
    brokenLinks: number;
    externalLinks: number;
  };
}

type RevalidatePayload = {
  links: {
    id: string;
    brokenUrl: string;
    pageUrls: string[];
  }[];
  store_name?: string | null;
  user_id?: string | null;
};

type CombinedLinkResponse = {
  id: string;
  type: "broken" | "unauthorized" | "external";
  url: string;
  errorCode?: string;
  createdAt: string;
  occurrences: {
    pageTitle: string;
    pageUrl: string;
  }[];
};

type ScanApiResponse = {
  links: CombinedLinkResponse[];
  bannedWords: BannedWordTemplate[];
  total: number;
  stats: {
    broken: number;
    unauthorized: number;
    external: number;
    bannedWord: number;
  };
};

type CombinedLink = {
  id: string;
  type: "broken" | "external" | "unauthorized";
  url: string;
  action: "fix" | "warning";
  errorCode?: string;
  occurrences: { pageTitle: string; pageUrl: string }[];
};

type BannedWordTemplate = {
  id: string;
  url: string;
  bannedWords:  string[];
  warningWords: string[];
}

export default function ScanLogs({
  scan,
  scanRunning,
}: {
  scan: ScanWithCount;
  scanRunning: boolean;
}) {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([
    "broken",
    "external",
    "unauthorized",
  ]);
  const [page, setPage] = useState(1);
  const [bannedWordsPage, setBannedWordsPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalBannedWords, setTotalBannedWords] = useState(0);
  const limit = 50;
  const { data: session } = useSession();
  const scanId = scan.id;
  const [linksMap, setLinksMap] = useState<Map<string, CombinedLink>>(
    new Map()
  );
  const [bannedWordsMap, setBannedWordsMap] = useState<Map<string, BannedWordTemplate>>(new Map())

  const [stats, setStats] = useState({
    broken: 0,
    unauthorized: 0,
    external: 0,
    bannedWord: 0,
  });
  const [isCollapsedBannedWords, setIsCollapsedBannedWords] = useState(true);
  const [isCollapsedBrokenLinks, setIsCollapsedBrokenLinks] = useState(true);

  const getPagination = (current: number, total: number, delta = 2) => {
    const pages: (number | string)[] = [];
    for (let i = 1; i <= total; i++) {
      if (
        i === 1 ||
        i === total ||
        (i >= current - delta && i <= current + delta)
      ) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== "...") {
        pages.push("...");
      }
    }
    return pages;
  };

  const tableRef_BannedWords = useRef<HTMLTableElement | null>(null);

  const handleBannedWordsPageChange = (newPage: number) => {
    setBannedWordsPage(newPage);
    if (tableRef_BannedWords.current) {
      tableRef_BannedWords.current.scrollIntoView({ behavior: 'smooth' }); // or "auto"
    }
  };

  const tableRef_BrokenLinks = useRef<HTMLTableElement | null>(null);

  const handleBrokenLinksPageChange = (newPage: number) => {
    setPage(newPage);
    if (tableRef_BrokenLinks.current) {
      tableRef_BrokenLinks.current.scrollIntoView({ behavior: 'smooth' }); // or "auto"
    }
  };

  function handleDownloadCSV() {
    const rows = [
      ["Type", "URL", "Error Code", "First Page Title", "First Page URL"],
      ...Array.from(linksMap.values())
        .filter(
          (link) =>
            selectedTypes.includes(link.type) ||
            (link.type !== "broken" &&
              link.type !== "external" &&
              link.type !== "unauthorized" &&
              selectedTypes.includes("others"))
        )
        .map((link) => [
          link.type,
          link.url,
          link.errorCode || "",
          link.occurrences[0]?.pageTitle || "",
          link.occurrences[0]?.pageUrl || "",
        ]),
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const linkEl = document.createElement("a");
    linkEl.setAttribute("href", encodedUri);
    linkEl.setAttribute("download", `scan-${scanId}.csv`);
    document.body.appendChild(linkEl);
    linkEl.click();
    document.body.removeChild(linkEl);
  }

  useEffect(() => {
    setIsLoading(true);
    const params = new URLSearchParams();
    params.set("page", page.toString());
    selectedTypes.forEach((type) => params.append("type", type));

    axios
      .get<ScanApiResponse>(`/api/get-scan/${scanId}?${params.toString()}`)
      .then((res) => {
        const map = new Map<string, CombinedLink>();
        const bannedWordMap = new Map<string, BannedWordTemplate>();

        res.data.links.forEach((link) => {
          map.set(link.id, {
            id: link.id,
            type: link.type,
            url: link.url,
            action: ["broken"].includes(link.type) ? "fix" :  "warning",
            errorCode: link.errorCode,
            occurrences: link.occurrences,
          });
        });

        res.data.bannedWords.forEach((words) => {
          bannedWordMap.set(words.id, {
            id: words.id,
            url: words.url,
            bannedWords: words.bannedWords,
            warningWords: words.warningWords
          })

        })

        setLinksMap(map);
        setBannedWordsMap(bannedWordMap)
        setTotal(res.data.total || 0);
        setStats(res.data.stats || { broken: 0, unauthorized: 0, external: 0, bannedWord: 0 });
      })
      .finally(() => setIsLoading(false));
  }, [scanId, selectedTypes]);

  useEffect(() => {
    if (!scanRunning || !session?.user || page !== 1) return;

    socket.emit("join", { room: `scan-${scanId}` });
    socket.emit("join", { room: `scan-${session.user.id}` });

    const handleBrokenLinkDeleted = ({
      brokenLinkId,
    }: {
      brokenLinkId: string;
    }) => {
      setLinksMap((prev) => {
        if (!prev.has(brokenLinkId)) return prev;
        const newMap = new Map(prev);
        newMap.delete(brokenLinkId);
        return newMap;
      });
    };

    const handleBrokenOccurrence = (occ: BrokenLinkOccurrence) => {
      setLinksMap((prev) => {
        const link = prev.get(occ.brokenLinkId);
        if (!link) return prev;

        const newMap = new Map(prev);
        const updatedLink = {
          ...link,
          occurrences: [
            ...link.occurrences.slice(-9), // limit to last 10
            {
              pageTitle: occ.pageTitle,
              pageUrl: occ.pageUrl,
            },
          ],
        };
        newMap.set(link.id, updatedLink);
        return newMap;
      });
    };

    const handleNewBrokenLink = (newLink: BrokenLink) => {
      setLinksMap((prev) => {
        if (prev.has(newLink.id)) return prev;

        const newMap = new Map(prev);
        newMap.set(newLink.id, {
          id: newLink.id,
          type: newLink.errorCode === "404" ? "broken" : "unauthorized",
          url: newLink.brokenUrl,
          action: newLink.errorCode === "404" ? "fix" : "warning",
          errorCode: newLink.errorCode,
          occurrences: [],
        });

        return newMap;
      });
    };

    socket.on("brokenlink:deleted", handleBrokenLinkDeleted);
    socket.on("brokenlink:new", handleNewBrokenLink);
    socket.on("brokenlink:occurrence", handleBrokenOccurrence);

    return () => {
      socket.emit("leave", { room: `scan-${scanId}` });
      socket.off("brokenlink:deleted", handleBrokenLinkDeleted);
      socket.off("brokenlink:new", handleNewBrokenLink);
      socket.off("brokenlink:occurrence", handleBrokenOccurrence);
    };
  }, [scanId, scanRunning, session, page]);



  useEffect(() => {
    if(isCollapsedBrokenLinks == false){
      setIsCollapsedBannedWords(true)
    }
  }, [isCollapsedBrokenLinks])


  useEffect(() => {
    if(isCollapsedBannedWords == false){
      setIsCollapsedBrokenLinks(true)
    }
  }, [isCollapsedBannedWords])



  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  const visibleLinks = useMemo(() => {
    return Array.from(linksMap.values()).slice(limit*(page-1), limit*page).filter(
      (link) =>
        selectedTypes.includes(link.type) ||
        (!["broken", "external", "unauthorized"].includes(link.type) &&
          selectedTypes.includes("others"))
    );
  }, [linksMap, page, selectedTypes]);

  const visibleBannedWords = useMemo(() => {
    return Array.from(bannedWordsMap.values()).slice(limit*(bannedWordsPage-1), limit*bannedWordsPage);
  }, [bannedWordsMap, bannedWordsPage])

  const pagination = getPagination(page, Math.ceil(total / limit));
  const bannedWordsPagination = getPagination(bannedWordsPage, Math.ceil(totalBannedWords / limit));

  return (
    <div className="bg-sidebar rounded-xl p-2">
      <div className="flex flex-wrap justify-between items-center mb-4 gap-4 p-2 bg-background rounded-2xl">
        {/* Left: Filter and Stats */}
        <div className="flex items-center gap-6 flex-wrap">
          {/* Filter */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">Filter:</label>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  {selectedTypes.length > 0
                    ? `Showing: ${selectedTypes.join(", ")}`
                    : "Filter by Type"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="start">
                {["broken", "external", "unauthorized", "others"].map(
                  (type) => (
                    <DropdownMenuCheckboxItem
                      key={type}
                      checked={selectedTypes.includes(type)}
                      onCheckedChange={(checked) => {
                        setSelectedTypes((prev) =>
                          checked
                            ? [...prev, type]
                            : prev.filter((t) => t !== type)
                        );
                        setPage(1);
                        setIsLoading(true);
                      }}
                      onSelect={(e) => e.preventDefault()}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </DropdownMenuCheckboxItem>
                  )
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap gap-3 text-sm">
            <span>
              Found{" "}
              <span className="text-destructive font-bold">{stats.broken}</span>{" "}
              Broken,{" "}
              <span className="text-yellow-500 font-bold">
                {stats.external}
              </span>{" "}
              External, and{" "}
              <span className="text-yellow-500 font-bold">
                {stats.unauthorized}
              </span>{" "}
              Unauthorized, and{" "}
              <span className="text-yellow-500 font-bold">{stats.bannedWord}</span> Banned Word
            </span>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="text-primary"
            disabled={scan.validating as boolean}
            onClick={async () => {
              try {
                const res = await fetch(
                  `/api/get-scan/${scan.id}?type=broken&errorCode=404&all=true`
                );
                const data = await res.json();

                const allBroken404 = data.links || [];

                if (allBroken404.length === 0) {
                  toast.warning("No 404 links to revalidate");
                  return;
                }

                const payload: RevalidatePayload = {
                  links: allBroken404.map((link: CombinedLinkResponse) => ({
                    id: link.id,
                    brokenUrl: link.url,
                    pageUrls: link.occurrences.map((o) => o.pageUrl),
                  })),
                  store_name: scan.storeName,
                  user_id: scan.userId,
                };

                const revalidateRes = await fetch(
                  `${BACKEND_URL}/revalidate-fix/${scan.id}`,
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                  }
                );

                if (revalidateRes.ok) {
                  toast.success("Revalidation started for all 404 links");
                } else {
                  toast.error("Failed to revalidate 404 links");
                }
              } catch (err) {
                console.error(err);
                toast.error("Something went wrong");
              }
            }}
          >
            Validate Fix
          </Button>

          {visibleLinks.length > 0 && (
            <Button variant="ghost" size="sm" onClick={handleDownloadCSV}>
              <Download className="!h-8 !w-8 text-primary" />
            </Button>
          )}
        </div>
      </div>


      <Table ref={tableRef_BrokenLinks}>{/*Headre Table*/}
        <TableHeader>
          <TableRow 
            onClick={() => setIsCollapsedBrokenLinks(!isCollapsedBrokenLinks)}
            style={{cursor: "pointer"}}
            >
            <TableHead className="w-[100px]">
              {/* 2️⃣ Toggle collapse state on button click */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsCollapsedBrokenLinks(!isCollapsedBrokenLinks)} // 👈 toggles isCollapsed
                >
                  {isCollapsedBrokenLinks ? "▶ Show" : "▼ Hide"} {/* 👈 button text changes based on state */}
                </Button>
              </TableHead>
            <TableHead className="w-[500px]"
              style={{paddingRight:"300px"}}
            >
                Broken / External Links
            </TableHead>
          </TableRow>
        </TableHeader>
      </Table>
      
      {isCollapsedBrokenLinks ? (<></>
      ) : isLoading ? (
        <Table>
          <TableHeader>
            <TableRow key={"Loading"}>
              <TableCell colSpan={7} className="text-center py-10">
                <span className="text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Loading scan data...
                </span>
              </TableCell>
            </TableRow>
          </TableHeader>
        </Table>
      ) : visibleLinks.length === 0 ? (
        <Table>
          <TableHeader>
            <TableRow key={"Empty"}>
              <TableCell colSpan={7} className="text-center py-10">
                <span className="text-muted-foreground">
                  There Are No Broken / External Links !!
                </span>
              </TableCell>
            </TableRow>
          </TableHeader>
        </Table>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[10px]" />
                <TableHead className="w-[50px]">Type</TableHead>
                <TableHead className="w-[50px]">Action</TableHead>
                <TableHead className="w-[200px]">Link</TableHead>
                <TableHead className="w-[250px]">Title</TableHead>
                <TableHead className="w-[100px]">Sources</TableHead>
              </TableRow>
            </TableHeader>
          
            <TableBody>
              {isCollapsedBrokenLinks ? (<></>
              ) : isLoading ? (
                <TableRow key={"Loading"}>
                  <TableCell colSpan={7} className="text-center py-10">
                    <span className="text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Loading scan data...
                    </span>
                  </TableCell>
                </TableRow>
              ) : visibleLinks.length === 0 ? (
                <TableRow key={"NoLinks"}>
                  <TableCell colSpan={7} className="text-center py-10">
                    <span className="text-muted-foreground italic">
                      No broken or external links found in this scan.
                    </span>
                  </TableCell>
                </TableRow>
              ) : (
                visibleLinks.map((link, i) => (
                  <TableRow key={`${link.type}-${link.id}-${i + page}`}>
                    <TableCell>{(page - 1) * limit + (i + 1)}</TableCell>
                    <TableCell className="capitalize">{link.type}</TableCell>
                    <TableCell>
                      <Badge
                        variant={link.action === "fix" ? "destructive" : "warning"}
                      >
                        {link.action === "fix" ? "Fix" : "Warning"}
                      </Badge>
                    </TableCell>
                    <TableCell className="gap-2 max-w-[400px] flex text-center text-sm justify-start">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-fit w-fit shrink-0 mr-1"
                        onClick={() => copyToClipboard(link.url || "")}
                      >
                        <Copy className="!h-4 !w-4" />
                      </Button>
                      <span className="truncate max-w-[250px]">{link.url}</span>
                    </TableCell>
                    <TableCell className="max-w-[450px] text-sm text-left">
                      <div className="flex items-center gap-2 w-full justify-start">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-fit w-fit shrink-0 mr-1"
                          onClick={() =>
                            copyToClipboard(
                              cleanTitle(
                                link.occurrences[0]?.pageTitle,
                                scan.storeName || ""
                              ) || ""
                            )
                          }
                        >
                          <Copy className="!h-4 !w-4" />
                        </Button>
                        <span className="truncate flex-1">
                          {link.occurrences[0]?.pageTitle}
                        </span>
                        <Link
                          href={link.occurrences[0]?.pageUrl || "#"}
                          target="_blank"
                        >
                          <div className="justify-end inline-flex">
                            <Eye className="!h-4.5 !w-4.5 !hover:cursor-pointer" />
                          </div>
                        </Link>
                      </div>
                    </TableCell>

                    <TableCell>
                      {link.occurrences.length > 1 ? (
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="outline">
                              View Pages ({link.occurrences.length - 1})
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-h-[80vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>Occurrences of</DialogTitle>
                              <p className="text-sm font-mono text-muted-foreground break-all">
                                {link.url}
                              </p>
                            </DialogHeader>
                            <ul className="mt-2 list-none pl-1 space-y-2 text-sm">
                              {link.occurrences.slice(1).map((occ, idx) => (
                                <li
                                  key={idx + (page - 1) * limit}
                                  className="flex items-center gap-3 justify-between"
                                >
                                  <div className="flex items-center gap-2 flex-1 min-w-0">
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-fit w-fit shrink-0 mr-3"
                                      onClick={() =>
                                        copyToClipboard(
                                          cleanTitle(
                                            occ.pageTitle,
                                            scan.storeName || ""
                                          ) || ""
                                        )
                                      }
                                    >
                                      <Copy className="!h-4 !w-4" />
                                    </Button>
                                    <span>
                                      {idx + 1} -{" "}
                                      {cleanTitle(
                                        occ.pageTitle,
                                        scan.storeName || ""
                                      ) || ""}
                                      <Eye className="ml-2 !h-4 !w-4 text-muted-foreground inline-flex" />
                                    </span>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </DialogContent>
                        </Dialog>
                      ) : (
                        <span className="text-muted-foreground italic">1 page</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {!isLoading && total > limit && (
            <div className="flex gap-2 mt-4 justify-center items-center">
              {pagination.map((p, idx) =>
                p === "..." ? (
                  <span key={`ellipsis-${idx}`} className="text-muted-foreground">
                    ...
                  </span>
                ) : (
                  <Button
                    key={`page-${p}`}
                    size="sm"
                    variant={p === page ? "default" : "outline"}
                    onClick={() => handleBrokenLinksPageChange(p as number)}
                  >
                    {p}
                  </Button>
                )
              )}
            </div>
          )}
        </>
      )}

      {/*region CS Codes*/}
      <Table ref={tableRef_BannedWords}>{/*Headre Table*/}
        <TableHeader>
          <TableRow 
            onClick={() => setIsCollapsedBannedWords(!isCollapsedBannedWords)}
            style={{cursor: "pointer"}}
          >
            <TableHead className="w-[100px]">
              {/* 2️⃣ Toggle collapse state on button click */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsCollapsedBannedWords(!isCollapsedBannedWords)} // 👈 toggles isCollapsed
                >
                  {isCollapsedBannedWords ? "▶ Show" : "▼ Hide"} {/* 👈 button text changes based on state */}
                </Button>
            </TableHead>
            <TableHead className="w-[500px]"
              style={{paddingRight:"300px"}}
            >
              Banned Words
            </TableHead>
          </TableRow>
        </TableHeader>
      </Table>
      
      {isCollapsedBannedWords ? (<></>
      ) : isLoading ? (
        <Table>
          <TableHeader>
            <TableRow key={"Loading"}>
              <TableCell colSpan={7} className="text-center py-10">
                <span className="text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Loading scan data...
                </span>
              </TableCell>
            </TableRow>
          </TableHeader>
        </Table>
      ) : visibleBannedWords.length === 0 ? (
          <Table>
            <TableHeader>
              <TableRow key={"Empty"}>
                <TableCell colSpan={7} className="text-center py-10">
                  <span className="text-muted-foreground">
                    There Are No Banned Words !!
                  </span>
                </TableCell>
              </TableRow>
            </TableHeader>
          </Table>
      ) : (
        <>
          <Table>
            <TableHeader></TableHeader>
            <TableBody>
              {visibleBannedWords.map((words, i) => (
                  <TableRow key={`${words.id}-${i + bannedWordsPage}`}>
                    <TableCell>{(bannedWordsPage - 1) * limit + (i + 1)}</TableCell>
                    <TableCell className="capitalize">Banned Words</TableCell>
                    <TableCell>
                      <Badge
                        variant={"destructive"}
                      >
                        Fix
                      </Badge> : {words.bannedWords}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={"warning"}
                      >
                        Warning
                      </Badge> : {words.warningWords}
                    </TableCell>
                    <TableCell className="gap-2 max-w-[400px] flex text-center text-sm justify-start">
                      {words.bannedWords}
                    </TableCell>
                    <TableCell className="max-w-[450px] text-sm text-left">
                      {words.warningWords}
                    </TableCell>
                  </TableRow>
                ))
              }
            </TableBody>
          </Table>
          {!isLoading && total > limit && (
            <div className="flex gap-2 mt-4 justify-center items-center">
              {bannedWordsPagination.map((p, idx) =>
                p === "..." ? (
                  <span key={`ellipsis-${idx}`} className="text-muted-foreground">
                    ...
                  </span>
                ) : (
                  <Button
                    key={`page-${p}`}
                    size="sm"
                    variant={p === page ? "default" : "outline"}
                    onClick={() => handleBannedWordsPageChange(p as number)}
                  >
                    {p}
                  </Button>
                )
              )}
            </div>
          )}
        </>
      )}

     {/*endregion*/}


    </div>
  );
}

function cleanTitle(title: string, storeName: string): string {
  if (!title || !storeName) return title;

  const escapedStore = storeName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const patterns = [
    new RegExp(`\\s*[-–|:]\\s*${escapedStore}$`, "i"), // match: " - Store", " – Store", " | Store"
    new RegExp(`\\s*${escapedStore}$`, "i"), // fallback: just store at end
  ];

  for (const pattern of patterns) {
    if (pattern.test(title)) {
      return title.replace(pattern, "").trim();
    }
  }

  return title;
}
