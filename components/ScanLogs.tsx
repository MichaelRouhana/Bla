"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  Paper,
  LinearProgress,
  Box,
  Typography,
  IconButton,
  Checkbox,
  FormControlLabel,
  CircularProgress,
} from "@mui/material";
import {
  BrokenLink,
  BrokenLinkOccurrence,
  ExternalLink,
  ExternalLinkOccurrence,
  Feature,
  Scan,
} from "@prisma/client";
import axios from "axios";
import { useSession } from "next-auth/react";
import socket from "@/lib/socket";
import { toast } from "@/components/ui/sonner";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  Pencil,
  StopCircle,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { BACKEND_URL } from "@/lib/config";
import { IconRefresh } from "@tabler/icons-react";

import '../app/titleWidth.css'
import '../app/features.css'

interface ScanWithCount extends Scan {
  _count?: {
    brokenLinks: number;
    externalLinks: number;
  };
}

interface SocketBrokenLink extends BrokenLink{
  _id : string;
}

interface SocketExternalLink extends ExternalLink{
  _id : string;
}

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
  shopifyId: string;
  bannedWords: BannedWordTemplate[];
  warningWords: WarningWordTemplate[];
  businessInfo: BusinessInfoTemplate[];
  extractedBusinessInfo: ExtractedBusinessInfoTemplate[];
  businessInfoErrors: BusinessInfoErrorsTemplate[];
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
  title: string;
  resourceType: string;
  resourceId: string;
  productId: string | null;
  bannedWords: string[];
};

type SocketBannedWordTemplate = {
  _id: string;
  url: string;
  title: string;
  resourceType: string;
  resourceId: string;
  productId: string | null;
  bannedWords: string[];
};

type WarningWordTemplate = {
  id: string;
  url: string;
  title: string;
  resourceType: string;
  resourceId: string;
  productId: string | null;
  warningWords: string[];
};

type SocketWarningWordTemplate = {
  _id: string;
  url: string;
  title: string;
  resourceType: string;
  resourceId: string;
  productId: string | null;
  warningWords: string[];
};

type BusinessInfoTemplate = {
  id: string;
  key: string;
  value: string;
}

type SocketBusinessInfoTemplate = {
  _id: string;
  key: string;
  value: string;
}

type ExtractedBusinessInfoTemplate = {
  id: string;
  key: string;
  value: string;
  url: string;
  section: string;
}

type SocketExtractedBusinessInfoTemplate = {
  _id: string;
  key: string;
  value: string;
  url: string;
  section: string;
}

type BusinessInfoErrorsTemplate = {
  id: string;
  key: string | null;
  key1: string | null;
  key2: string | null;
  value: string | null;
  value1: string | null;
  value2: string | null;
  found_in: string | null;
  missing_in: string | null;
  url: string | null;
  text: string | null;
  url1: string | null;
  url2: string | null;
  page_url: string | null;
  page_title: string | null;
  error_type: string | null;
}

type SocketBusinessInfoErrorsTemplate = {
  _id: string;
  key: string | null;
  key1: string | null;
  key2: string | null;
  value: string | null;
  value1: string | null;
  value2: string | null;
  found_in: string | null;
  missing_in: string | null;
  url: string | null;
  text: string | null;
  url1: string | null;
  url2: string | null;
  page_url: string | null;
  page_title: string | null;
  error_type: string | null;
}

type BannedWordTypeTemplate = {
  id: string;
  url: string;
  title: string;
  resourceType: string;
  resourceId: string;
  productId: string | null;
  action: string;
  words: string[];
};

type BusinessInfoTypeTemplate = {
  id: string;
  type: string;
  action: string;
  info: string;
  sources: string[];
}

type FeaturesObject = {
  BrokenLinks: Feature;
  ProductsDescription: Feature;
  BusinessInfo: Feature;
};

export default function ScanLogs({
  scan,
  scanRunning,
  scanFeatures,
  empersonatedUserId,
}: {
  scan: ScanWithCount;
  scanRunning: boolean;
  scanFeatures: Feature[];
  empersonatedUserId : string;
}) {
  const [isLoadingLinks, setIsLoadingLinks] = useState<boolean>(false);
  const [isLoadingWords, setIsLoadingWords] = useState<boolean>(false);
  const [isLoadingBusinessInfo, setIsLoadingBusinessInfo] = useState<boolean>(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>(["broken","external","unauthorized",]);
  const selectedTypesRef001 = useRef(selectedTypes);
  const [selectedBannedWordTypes, setSelectedBannedWordTypes] = useState<string[]>(["banned", "warning"]);
  const selectedBannedWordTypesRef001 = useRef(selectedBannedWordTypes)
  const [selectedBusinessInfoTypes, setSelectedBusinessInfoTypes] = useState<string[]>(["inserted", "extracted", "mismatch", "keyMismatch", "valueMismatch", "missingInfo", "linkMismatch", "linkTextMismatch"])
  const [page, setPage] = useState(1);
  const [bannedWordsPage, setBannedWordsPage] = useState(1);
  const [businessInfoPage, setBusinessInfoPage] = useState(1);
  const limit = 50;
  const { data: session } = useSession();
  const scanId = scan.id;
  const [linksMap, setLinksMap] = useState<Map<string, CombinedLink>>(new Map());
  const [bannedWordsMap, setBannedWordsMap] = useState<Map<string, BannedWordTemplate>>(new Map());
  const [warningWordsMap, setWarningWordsMap] = useState<Map<string, WarningWordTemplate>>(new Map());
  const [businessInfoMap, setBusinessInfoMap] = useState<Map<string, BusinessInfoTemplate>>(new Map());
  const [extractedBusinessInfoMap, setExtractedBusinessInfoMap] = useState<Map<string, ExtractedBusinessInfoTemplate>>(new Map());
  const [businessInfoErrorsMap, setBusinessInfoErrorsMap] = useState<Map<string, BusinessInfoErrorsTemplate>>(new Map());

  const [sortedFeatures, setSortedFeatures] = useState<FeaturesObject>({
    BrokenLinks: {
      id: "",
      scanId: "",
      featureName: "BrokenLinks",
      scans: 0,
      status: "",
      lastScaned: new Date(0),
      userId: "",
      pagesFound: 0,
      totalCrawled: 0,
      errors: 0,
      warnings: 0,
      taskId:"",
    },
    ProductsDescription: {
      id: "",
      scanId: "",
      featureName: "ProductsDescription",
      scans: 0,
      status: "",
      lastScaned: new Date(0),
      userId: "",
      pagesFound: 0,
      totalCrawled: 0,
      errors: 0,
      warnings: 0,
      taskId:"",
    },
    BusinessInfo: {
      id: "",
      scanId: "",
      featureName: "BusinessInfo",
      scans: 0,
      status: "",
      lastScaned: new Date(0),
      userId: "",
      pagesFound: 0,
      totalCrawled: 0,
      errors: 0,
      warnings: 0,
      taskId:"",
    }
  });

  const [isCollapsedBannedWords, setIsCollapsedBannedWords] = useState(true);
  const [isCollapsedBrokenLinks, setIsCollapsedBrokenLinks] = useState(true);
  const [isCollapsedBusinessInfo, setIsCollapsedBusinessInfo] = useState(true);

  const [showBrokenLinks, setShowBrokenLinks] = useState(true);
  const [showExternalLinks, setShowExternalLinks] = useState(true);
  const [showUnauthorizedLinks, setShowUnauthorizedLinks] = useState(true);
  const [showOtherLinks, setShowOtherLinks] = useState(true);
  const [showBannedWords, setShowBannedWords] = useState(true);
  const [showWarningWords, setShowWarningWords] = useState(true);
  const [showInsertedBusinessInfo, setShowInsertedBusinessInfo] = useState(true);
  const [showExtractedBusinessInfo, setShowExtractedBusinessInfo] = useState(true);
  const [showValueMismatchBusinessErrors, setShowValueMismatchBusinessErrors] = useState(true);
  const [showKeyMismatchBusinessErrors, setShowKeyMismatchBusinessErrors] = useState(true);
  const [showLinkMismatchBusinessErrors, setShowLinkMismatchBusinessErrors] = useState(true);
  const [showLinkTextMismatchBusinessErrors, setShowLinkTextMismatchBusinessErrors] = useState(true);
  const [showMissingBusinessInfo, setShowMissingBusinessInfo] = useState(true);

  const prevBrokenLinksStatus = useRef("running");
  const prevProductsDescriptionStatus = useRef("running");
  const prevBusinessInfoStatus = useRef("running");

  const shopifyAdminBaseUrl = "https://admin.shopify.com/store/";
  const shopifyAdminProductUrl = "/products/";

  const tableRowRef_BannedWords = useRef<HTMLTableRowElement | null>(null);
  const tableRowRef_BrokenLinks = useRef<HTMLTableRowElement | null>(null);
  const tableRowRef_BusinessInfo = useRef<HTMLTableRowElement | null>(null);

  // Initialize socket events and data loading
  useEffect(() => {
    if (sortedFeatures.BrokenLinks.status !== "running" &&  sortedFeatures.BrokenLinks.status !== "queued" 
        && sortedFeatures.ProductsDescription.status !== "running" && sortedFeatures.ProductsDescription.status !== "queued" 
        && sortedFeatures.BusinessInfo.status !== "running" && sortedFeatures.BusinessInfo.status !== "queued"
        || !session?.user || !socket) return;

    socket.emit("join-scan", { room: `scan-${scanId}` });

    const handleBrokenLinkDeleted = ({ brokenLinkId }: { brokenLinkId: string }) => {
      setLinksMap((prev) => {
        if (!prev.has(brokenLinkId)) return prev;
        const newMap = new Map(prev);
        newMap.delete(brokenLinkId);
        return newMap;
      });
    };

    const handleNewBrokenLink = (newLink: SocketBrokenLink) => {
      setLinksMap((prev) => {
        if (prev.has(newLink._id)) return prev;
        const newMap = new Map(prev);
        newMap.set(newLink._id, {
          id: newLink._id,
          type: newLink.errorCode === "404" ? "broken" : "unauthorized",
          url: newLink.brokenUrl,
          action: newLink.errorCode === "404" ? "fix" : "warning",
          errorCode: newLink.errorCode,
          occurrences: [],
        });
        return newMap;
      });
    };

    const handleNewBannedWord = (newWord : SocketBannedWordTemplate) => {
      setBannedWordsMap((prev) => {
        const newMap = new Map(prev);
        newMap.set(newWord._id, {
          id: newWord._id,
          url: newWord.url,
          title: newWord.title,
          resourceType: newWord.resourceType,
          resourceId: newWord.resourceId,
          productId: newWord && newWord.productId && newWord.productId != null ? newWord.productId : newWord.resourceId,
          bannedWords: newWord.bannedWords,
        });
        return newMap;
      })
    }

    socket.on("brokenlink:deleted", handleBrokenLinkDeleted);
    socket.on("brokenlink:new", handleNewBrokenLink);
    socket.on("bannedWord:new", handleNewBannedWord);

    return () => {
      if (socket) {
        socket.emit("leave", { room: `scan-${scanId}` });
        socket.off("brokenlink:deleted", handleBrokenLinkDeleted);
        socket.off("brokenlink:new", handleNewBrokenLink);
        socket.off("bannedWord:new", handleNewBannedWord);
      }
    };
  }, [scanId, scanRunning, session?.user, sortedFeatures.BrokenLinks.status, sortedFeatures.ProductsDescription.status, sortedFeatures.BusinessInfo.status]);

  // Sort features on load
  useEffect(() => {
    const newArr: FeaturesObject = {
      BrokenLinks: {
        id: "",
        scanId: "",
        featureName: "BrokenLinks",
        scans: 0,
        status: "",
        lastScaned: new Date(0),
        userId: "",
        pagesFound: 0,
        totalCrawled: 0,
        errors: 0,
        warnings: 0,
        taskId:"",
      },
      ProductsDescription: {
        id: "",
        scanId: "",
        featureName: "ProductsDescription",
        scans: 0,
        status: "",
        lastScaned: new Date(0),
        userId: "",
        pagesFound: 0,
        totalCrawled: 0,
        errors: 0,
        warnings: 0,
        taskId:"",
      },
      BusinessInfo: {
        id: "",
        scanId: "",
        featureName: "BusinessInfo",
        scans: 0,
        status: "",
        lastScaned: new Date(0),
        userId: "",
        pagesFound: 0,
        totalCrawled: 0,
        errors: 0,
        warnings: 0,
        taskId:"",
      },
    };

    for (let i = 0; i < scanFeatures.length; i++) {
      if (scanFeatures[i].featureName === "BrokenLinks") {
        newArr.BrokenLinks = scanFeatures[i];
      }
      if (scanFeatures[i].featureName === "ProductsDescription") {
        newArr.ProductsDescription = scanFeatures[i];
      }
      if(scanFeatures[i].featureName === "BusinessInformation"){
        newArr.BusinessInfo = scanFeatures[i];
      }
    }

    setSortedFeatures(newArr);
  }, [scanId, session, scanFeatures]);

  // Load data when features complete
  useEffect(() => {
    if (sortedFeatures.BrokenLinks.status !== "running") {
      if (prevBrokenLinksStatus.current === "running") {
        setIsLoadingLinks(true);
        const params = new URLSearchParams();
        params.set("page", "1");
        const getShopifyId = scan.shopifyId == null || scan.shopifyId == undefined || scan.shopifyId.length <= 0 ? true : false;
        params.set("getShopifyId", getShopifyId ? "true" : "false");
        selectedTypes.forEach((type) => params.append("type", type));
        
        axios.get<ScanApiResponse>(`/api/get-scan/${scanId}?${params.toString()}`)
          .then((res) => {
            const map = new Map<string, CombinedLink>();
            res.data.links.forEach((link) => {
              map.set(link.id, {
                id: link.id,
                type: link.type,
                url: link.url,
                action: ["broken"].includes(link.type) ? "fix" : "warning",
                errorCode: link.errorCode,
                occurrences: link.occurrences,
              });
            });
            if (getShopifyId) {
              scan.shopifyId = res.data.shopifyId;
            }
            setLinksMap(map);
          })
          .finally(() => setIsLoadingLinks(false));
      }
    } else {
      if(prevBrokenLinksStatus.current !== "running"){
        setLinksMap(new Map<string, CombinedLink>());
      }
    }

    prevBrokenLinksStatus.current = "" + sortedFeatures.BrokenLinks.status;
  }, [sortedFeatures, scan, scanId, selectedTypes]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  const filteredLinks = useMemo(() => {
    return Array.from(linksMap.values()).filter(
      (link) =>
        selectedTypes.includes(link.type) ||
        (!["broken", "external", "unauthorized"].includes(link.type) &&
          selectedTypes.includes("others"))
    );
  }, [linksMap, selectedTypes]);

  const visibleLinks = useMemo(() => {
    return filteredLinks.slice(limit * (page - 1), limit * page);
  }, [filteredLinks, page]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    if (tableRowRef_BrokenLinks.current) {
      tableRowRef_BrokenLinks.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleDownloadCSV = () => {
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
    linkEl.setAttribute("download", `scan-links-${scanId}.csv`);
    document.body.appendChild(linkEl);
    linkEl.click();
    document.body.removeChild(linkEl);
  };

  const cleanTitle = (title: string, storeName: string): string => {
    if (!title || !storeName) return title;
    const escapedStore = storeName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const patterns = [
      new RegExp(`\\s*[-–|:]\\s*${escapedStore}$`, "i"),
      new RegExp(`\\s*${escapedStore}$`, "i"),
    ];
    for (const pattern of patterns) {
      if (pattern.test(title)) {
        return title.replace(pattern, "").trim();
      }
    }
    return title;
  };

  const renderFeatureRow = (
    featureName: string,
    feature: Feature,
    isCollapsed: boolean,
    setIsCollapsed: (value: boolean) => void,
    tableRef: React.RefObject<HTMLTableRowElement | null>,
    rescanButtonId: string
  ) => (
    <TableRow 
      ref={tableRef}
      onClick={() => setIsCollapsed(!isCollapsed)}
      sx={{ cursor: "pointer" }}
    >
      <TableCell sx={{ textAlign: "right", paddingRight: 0 }}>
        <Button
          variant="text"
          size="small"
          onClick={() => setIsCollapsed(!isCollapsed)}
        >
          {isCollapsed ? (
            <ChevronDown style={{ width: 16, height: 16 }} />
          ) : (
            <ChevronUp style={{ width: 16, height: 16 }} />
          )}
        </Button>
      </TableCell>
      <TableCell sx={{ textAlign: "left", paddingLeft: 0 }}>
        {featureName}
      </TableCell>
      <TableCell sx={{ textAlign: "left", color: "white" }}>
        {feature.errors}&nbsp;Errors&nbsp;&nbsp;&nbsp;
        {feature.warnings}&nbsp;Warnings
      </TableCell>
      <TableCell sx={{ textAlign: "left", color: "white" }}>
        {feature.scans || 0} {feature.scans === 1 ? "Scan" : "Scans"}
      </TableCell>
      <TableCell sx={{ textAlign: "left", color: "white" }}>
        {feature.lastScaned && new Date(feature.lastScaned).getMilliseconds() > 0 ? (
          <> Last Scanned {" "} {new Date(feature.lastScaned).toLocaleString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              hour12: false,
            })}
          </>
        ) : (
          <Box sx={{width:"200px", textAlign:"center"}}> - </Box>
        )}
      </TableCell>
      <TableCell>
        {feature.status === "running" || feature.status === "queued" ? (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'primary.main' }}>
            <CircularProgress size={20} sx={{ color: 'primary.main' }} />
            &nbsp; {feature.status}...
          </Box>
        ) : feature.scans && feature.scans > 0 ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'center', color: 'success.main' }}>
            <CheckCircle2 style={{ width: 20, height: 20 }} /> &nbsp; Finished
          </Box>
        ) : (
          <Box sx={{width:"100px"}}></Box>
        )}
      </TableCell>
      <TableCell>
        {feature.status === "running" ? (
          <Button size="small" variant="outlined">
            <StopCircle style={{ width: 24, height: 24, color: 'red' }} />
          </Button>
        ) : feature.status === "queued" ? (
          <Button size="small" variant="outlined">
            <XCircle style={{ width: 24, height: 24, color: 'red' }} />
          </Button>
        ) : (
          <Button id={rescanButtonId} variant="outlined">
            <IconRefresh style={{ width: 24, height: 24, color: 'primary' }} />
          </Button>
        )}
      </TableCell>
      <TableCell>
        <IconButton onClick={(e) => { e.stopPropagation(); handleDownloadCSV(); }}>
          <Download style={{ width: 20, height: 20 }} />
        </IconButton>
      </TableCell>
    </TableRow>
  );

  const renderProgressRow = (feature: Feature) => (
    feature.status === "running" && (
      <TableRow>
        <TableCell colSpan={8}>
          <Box sx={{ mb: 2, px: 4 }}>
            <Typography variant="body2" sx={{ textAlign: "center", mb: 1 }}>
              Scanning in progress...
            </Typography>
            <LinearProgress 
              variant={feature.pagesFound && feature.pagesFound > 0 && feature.totalCrawled != null ? "determinate" : "indeterminate"}
              value={
                feature.pagesFound && feature.pagesFound > 0 && feature.totalCrawled != null
                  ? Math.min((feature.totalCrawled / feature.pagesFound) * 100, 100)
                  : undefined
              }
              sx={{ height: 8, borderRadius: 4 }}
            />
            <Typography variant="caption" sx={{ display: 'block', textAlign: 'right', mt: 1 }}>
              {feature.pagesFound && feature.pagesFound > 0 && feature.totalCrawled != null
                ? `${feature.totalCrawled} / ${feature.pagesFound} pages (${Math.min(
                    Math.round((feature.totalCrawled / feature.pagesFound) * 100), 100
                  )}%)`
                : "Discovering pages..."}
            </Typography>
          </Box>
        </TableCell>
      </TableRow>
    )
  );

  const renderFilterRow = (filterOptions: { label: string; checked: boolean; onChange: (value: boolean) => void }[]) => (
    <TableRow>
      <TableCell>Filters</TableCell>
      <TableCell colSpan={7}>
        <Box sx={{ display: 'flex', gap: 3 }}>
          {filterOptions.map((option, index) => (
            <FormControlLabel
              key={index}
              control={
                <Checkbox
                  checked={option.checked}
                  onChange={(e) => option.onChange(e.target.checked)}
                  size="small"
                />
              }
              label={option.label}
            />
          ))}
        </Box>
      </TableCell>
    </TableRow>
  );

  const renderDataTable = (
    isLoading: boolean,
    data: any[],
    headers: string[],
    renderRow: (item: any, index: number) => React.ReactNode,
    currentPage: number,
    totalItems: number,
    onPageChange: (page: number) => void
  ) => {
    if (isLoading) {
      return (
        <TableRow>
          <TableCell colSpan={8}>
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 4 }}>
              <CircularProgress size={20} />
              <Typography sx={{ ml: 2 }}>Loading scan data...</Typography>
            </Box>
          </TableCell>
        </TableRow>
      );
    }

    if (data.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={8}>
            <Typography sx={{ textAlign: 'center', py: 4 }}>
              No Errors Detected !!
            </Typography>
          </TableCell>
        </TableRow>
      );
    }

    return (
      <TableRow>
        <TableCell colSpan={8}>
          <TableContainer component={Paper} sx={{ bgcolor: '#404040', mb: 3 }}>
            <Table>
              <TableHead>
                <TableRow>
                  {headers.map((header, index) => (
                    <TableCell key={index} sx={{ color: 'white' }}>
                      {header}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {data.map((item, index) => renderRow(item, index))}
              </TableBody>
            </Table>
          </TableContainer>
          {totalItems > limit && (
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, mt: 2 }}>
              {Array.from({ length: Math.ceil(totalItems / limit) }, (_, i) => i + 1).map((pageNum) => (
                <Button
                  key={pageNum}
                  size="small"
                  variant={pageNum === currentPage ? "contained" : "outlined"}
                  onClick={() => onPageChange(pageNum)}
                >
                  {pageNum}
                </Button>
              ))}
            </Box>
          )}
        </TableCell>
      </TableRow>
    );
  };

  const renderLinkRow = (link: CombinedLink, index: number) => (
    <TableRow key={`${link.type}-${link.id}-${index + page}`}>
      <TableCell>{(page - 1) * limit + (index + 1)}</TableCell>
      <TableCell sx={{ textTransform: 'capitalize' }}>{link.type}</TableCell>
      <TableCell sx={{ textAlign: 'center' }}>
        <Chip
          label={link.action === "fix" ? "Fix" : "Warning"}
          color={link.action === "fix" ? "error" : "warning"}
          size="small"
        />
      </TableCell>
      <TableCell>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton
            size="small"
            onClick={() => copyToClipboard(link.url || "")}
          >
            <Copy style={{ width: 16, height: 16 }} />
          </IconButton>
          <Typography 
            component="a" 
            href={link.url || ""} 
            target="_blank"
            sx={{ 
              maxWidth: 400, 
              overflow: 'hidden', 
              textOverflow: 'ellipsis',
              textDecoration: 'none',
              color: 'inherit'
            }}
          >
            {link.url}
          </Typography>
        </Box>
      </TableCell>
      <TableCell>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton
            size="small"
            onClick={() => copyToClipboard(
              cleanTitle(link.occurrences[0]?.pageTitle, scan.storeName || "") || ""
            )}
          >
            <Copy style={{ width: 16, height: 16 }} />
          </IconButton>
          <Typography sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {link.occurrences[0]?.pageTitle}
          </Typography>
          <IconButton
            component={Link}
            href={link.occurrences[0]?.pageUrl || "#"}
            target="_blank"
            size="small"
          >
            <Eye style={{ width: 16, height: 16 }} />
          </IconButton>
        </Box>
      </TableCell>
      <TableCell>
        {link.occurrences.length > 1 ? (
          <Button size="small" variant="outlined">
            View Pages ({link.occurrences.length - 1})
          </Button>
        ) : (
          <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
            1 page
          </Typography>
        )}
      </TableCell>
    </TableRow>
  );

  return (
    <Paper sx={{ bgcolor: 'background.paper', borderRadius: 3, p: 2 }}>
      <TableContainer>
        <Table>
          <TableHead>
            {renderFeatureRow(
              "Broken / External Links",
              sortedFeatures.BrokenLinks,
              isCollapsedBrokenLinks,
              setIsCollapsedBrokenLinks,
              tableRowRef_BrokenLinks,
              `${scanId}-brokenRescanButton`
            )}

            {renderProgressRow(sortedFeatures.BrokenLinks)}

            {!isCollapsedBrokenLinks && !isLoadingLinks && (
              renderFilterRow([
                { label: "Broken", checked: showBrokenLinks, onChange: setShowBrokenLinks },
                { label: "External", checked: showExternalLinks, onChange: setShowExternalLinks },
                { label: "Unauthorized", checked: showUnauthorizedLinks, onChange: setShowUnauthorizedLinks },
                { label: "Others", checked: showOtherLinks, onChange: setShowOtherLinks },
              ])
            )}

            {!isCollapsedBrokenLinks && (
              renderDataTable(
                isLoadingLinks,
                visibleLinks,
                ["#", "Type", "Action", "Link", "Title", "Sources"],
                renderLinkRow,
                page,
                filteredLinks.length,
                handlePageChange
              )
            )}

            {renderFeatureRow(
              "Pages Text",
              sortedFeatures.ProductsDescription,
              isCollapsedBannedWords,
              setIsCollapsedBannedWords,
              tableRowRef_BannedWords,
              `${scanId}-productRescanButton`
            )}

            {renderProgressRow(sortedFeatures.ProductsDescription)}

            {renderFeatureRow(
              "Business Info",
              sortedFeatures.BusinessInfo,
              isCollapsedBusinessInfo,
              setIsCollapsedBusinessInfo,
              tableRowRef_BusinessInfo,
              `${scanId}-businessRescanButton`
            )}

            {renderProgressRow(sortedFeatures.BusinessInfo)}
          </TableHead>
        </Table>
      </TableContainer>
    </Paper>
  );
}
