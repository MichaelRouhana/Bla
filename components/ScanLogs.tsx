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
import { toast } from "sonner";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  Loader2,
  Pencil,
  StopCircle,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { BACKEND_URL } from "@/lib/config";
import { IconRefresh } from "@tabler/icons-react";
import { Progress } from "@/components/ui/progress";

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
  const [linksMap, setLinksMap] = useState<Map<string, CombinedLink>>(
    new Map()
  );
  const [bannedWordsMap, setBannedWordsMap] = useState<
    Map<string, BannedWordTemplate>
  >(new Map());
  const [warningWordsMap, setWarningWordsMap] = useState<
    Map<string, WarningWordTemplate>
  >(new Map());

  const [businessInfoMap, setBusinessInfoMap] = useState<
  Map<string, BusinessInfoTemplate>
  >(new Map());
  const [extractedBusinessInfoMap, setExtractedBusinessInfoMap] = useState<
  Map<string, ExtractedBusinessInfoTemplate>
  >(new Map());
  const [businessInfoErrorsMap, setBusinessInfoErrorsMap] = useState<
  Map<string, BusinessInfoErrorsTemplate>
  >(new Map());

  useEffect(() => {
    if(selectedBusinessInfoTypes.includes("wdfdwqed")){
      // this is just a placeholder to prevent selectedBusinessInfoTypes from getting deleted during npm run build
      setSelectedBusinessInfoTypes((prev) => prev)
    }
  }, [selectedBusinessInfoTypes])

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

  const [validateAll, setValidateAll] = useState(true);
  const [validateBrokenLinks, setValidateBrokenLinks] = useState(true);
  const [validateBannedWords, setValidateBannedWords] = useState(true);

  const prevBrokenLinksStatus = useRef("running");
  const prevProductsDescriptionStatus = useRef("running");
  const prevBusinessInfoStatus = useRef("running");

  const shopifyAdminBaseUrl = "https://admin.shopify.com/store/";
  const shopifyAdminProductUrl = "/products/";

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

  const tableRowRef_BannedWords = useRef<HTMLTableRowElement | null>(null);

  const handleBannedWordsPageChange = (newPage: number) => {
    setBannedWordsPage(newPage);
    if (tableRowRef_BannedWords.current) {
      tableRowRef_BannedWords.current.scrollIntoView({ behavior: "smooth" }); // or "auto"
    }
  };

  const tableRowRef_BrokenLinks = useRef<HTMLTableRowElement | null>(null);

  const handleBrokenLinksPageChange = (newPage: number) => {
    setPage(newPage);
    if (tableRowRef_BrokenLinks.current) {
      tableRowRef_BrokenLinks.current.scrollIntoView({ behavior: "smooth" }); // or "auto"
    }
  };

  const tableRowRef_BusinessInfo = useRef<HTMLTableRowElement | null>(null);

  const handleBusinessInfoPageChange = (newPage: number) => {
    setBusinessInfoPage(newPage);
    if (tableRowRef_BusinessInfo.current) {
      tableRowRef_BusinessInfo.current.scrollIntoView({ behavior: "smooth" }); // or "auto"
    }
  };


  function handleDownloadCSV_BrokenLinks() {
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
  }

  function handleDownloadCSV_ProductionDescription() {
    const rows = [
      ["Type", "Title", "Url", "Words", "Admin Url"],
      ...Array.from(bannedWordsMap.values()).map((word) => [
        "Banned Word",
        word.title,
        word.url,
        word.bannedWords.join(", "),
        shopifyAdminBaseUrl +
          scan.shopifyId +
          shopifyAdminProductUrl +
          word.productId,
      ])
    ];

    const rows2 = [
      ...Array.from(warningWordsMap.values()).map((word) => [
        "Warning Word",
        word.title,
        word.url,
        word.warningWords.join(", "),
        shopifyAdminBaseUrl +
          scan.shopifyId +
          shopifyAdminProductUrl +
          word.productId,
      ]),
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n") +
      "\n" +
      rows2.map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const linkEl = document.createElement("a");
    linkEl.setAttribute("href", encodedUri);
    linkEl.setAttribute("download", `scan-description-${scanId}.csv`);
    document.body.appendChild(linkEl);
    linkEl.click();
    document.body.removeChild(linkEl);
  }

  function handleDownloadCSV_BusinessInfo() {
    const rows = [
      ["Type", "Action", "Info", "Sources"],
      ...Array.from(visibleBusinessInfos.values()).map((info) => [
        info.type,
        info.action,
        info.info,
        info.sources.join(", "),
      ])
    ];

    const rows2 = [
      ...Array.from(warningWordsMap.values()).map((word) => [
        "Warning Word",
        word.title,
        word.url,
        word.warningWords.join(", "),
        shopifyAdminBaseUrl +
          scan.shopifyId +
          shopifyAdminProductUrl +
          word.productId,
      ]),
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      rows.map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n") +
      "\n" +
      rows2.map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const linkEl = document.createElement("a");
    linkEl.setAttribute("href", encodedUri);
    linkEl.setAttribute("download", `scan-description-${scanId}.csv`);
    document.body.appendChild(linkEl);
    linkEl.click();
    document.body.removeChild(linkEl);
  }


  // useEffect(() => {

  //   const isUselessChangeInSelectedTypes = function (){
  //     try{
  //       let s1 = false;
  //       let s2 = false;
  //       if(selectedTypesRef001.current.length === selectedTypes.length){
  //         for(let i = 0; i < selectedTypes.length;i++){
  //           if(selectedTypesRef001.current[i] !== selectedTypes[i]){
  //             s1 = true;
  //             break;
  //           }
  //         }
  //       }
  //       else{
  //         s1 = true;
  //       }
  //       if(selectedBannedWordTypesRef001.current.length === selectedBannedWordTypes.length){
  //         for(let i = 0; i < selectedBannedWordTypes.length;i++){
  //           if(selectedBannedWordTypesRef001.current[i] !== selectedBannedWordTypes[i]){
  //             s2 = true;
  //             break;
  //           }
  //         }
  //       }
  //       else{
  //         s2 = true;
  //       }
  //       if(s1 || s2){
  //         selectedTypesRef001.current = selectedTypes
  //         selectedBannedWordTypesRef001.current = selectedBannedWordTypes
  //         return true;
  //       }
  //     }
  //     catch{
  //       selectedTypesRef001.current = selectedTypes
  //       selectedBannedWordTypesRef001.current = selectedBannedWordTypes
  //       return true;
  //     }
  //     return false;
  //   }

  //   if(isUselessChangeInSelectedTypes()) return;

  //   setIsLoading(true);
  //   const params = new URLSearchParams();
  //   params.set("page", "1");
  //   const getShopifyId =
  //     scan.shopifyId == null ||
  //     scan.shopifyId == undefined ||
  //     scan.shopifyId.length <= 0
  //       ? true
  //       : false;
  //   params.set("getShopifyId", getShopifyId ? "true" : "false");
  //   selectedTypes.forEach((type) => params.append("type", type));
  //   selectedBannedWordTypes.forEach((type) => params.append("wordsType", type));
  //   try {
  //     axios
  //       .get<ScanApiResponse>(`/api/get-scan/${scanId}?${params.toString()}`)
  //       .then((res) => {
  //         const map = new Map<string, CombinedLink>();
  //         const localBannedWordMap = new Map<string, BannedWordTemplate>();
  //         const localWarningWordsMap = new Map<string, WarningWordTemplate>();

  //         res.data.links.forEach((link) => {
  //           map.set(link.id, {
  //             id: link.id,
  //             type: link.type,
  //             url: link.url,
  //             action: ["broken"].includes(link.type) ? "fix" : "warning",
  //             errorCode: link.errorCode,
  //             occurrences: link.occurrences,
  //           });
  //         });

  //         res.data.bannedWords.forEach((words) => {
  //           localBannedWordMap.set(words.id, {
  //             id: words.id,
  //             url: words.url,
  //             title: words.title,
  //             productId: words.productId,
  //             bannedWords: words.bannedWords,
  //           });
  //         });

  //         res.data.warningWords.forEach((words) => {
  //           localWarningWordsMap.set(words.id, {
  //             id: words.id,
  //             url: words.url,
  //             title: words.title,
  //             productId: words.productId,
  //             warningWords: words.warningWords,
  //           });
  //         });

  //         if (getShopifyId) {
  //           scan.shopifyId = res.data.shopifyId;
  //         }

  //         setLinksMap(map);
  //         setBannedWordsMap(localBannedWordMap);
  //         setWarningWordsMap(localWarningWordsMap);
  //       })
  //       .finally(() => setIsLoading(false));
  //   } catch {}
  // }, [scanId, selectedBannedWordTypes, selectedTypes, scan]);

  useEffect(() => {
    
    if (sortedFeatures.BrokenLinks.status !== "running" &&  sortedFeatures.BrokenLinks.status !== "queued" 
        && sortedFeatures.ProductsDescription.status !== "running" && sortedFeatures.ProductsDescription.status !== "queued" 
        && sortedFeatures.BusinessInfo.status !== "running" && sortedFeatures.BusinessInfo.status !== "queued"
        || !session?.user) return;

    socket.emit("join-scan", { room: `scan-${scanId}` });
    //socket.emit("join", { room: `scan-${session.user.id}` });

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



    const handleExternalOccurrence = (occ: ExternalLinkOccurrence) => {
      setLinksMap((prev) => {
        const link = prev.get(occ.externalLinkId);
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

    const handleNewExternalLink = (newLink: SocketExternalLink) => {
      setLinksMap((prev) => {
        if (prev.has(newLink._id)) return prev;

        const newMap = new Map(prev);
        newMap.set(newLink._id, {
          id: newLink._id,
          type: "external",
          url: newLink.externalUrl,
          action: "warning",
          errorCode: undefined,
          occurrences: [],
        });

        return newMap;
      });
    };

    const handleNewWarningWord = (newWord : SocketWarningWordTemplate) => {
      
      setWarningWordsMap((prev) => {
        const newMap = new Map(prev);

        newMap.set(newWord._id, {
          id: newWord._id,
          url: newWord.url,
          title: newWord.title,
          resourceType: newWord.resourceType,
          resourceId: newWord.resourceId,
          productId: newWord && newWord.productId && newWord.productId != null ? newWord.productId : newWord.resourceId,
          warningWords: newWord.warningWords,
        });

        return newMap;
      })
    }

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


    const handleNewBusinessInfo = (newInfo : SocketBusinessInfoTemplate) => {
      
      setBusinessInfoMap((prev) => {
        const newMap = new Map(prev);

        newMap.set(newInfo._id, {
          id: newInfo._id,
          key: newInfo.key,
          value: newInfo.value,
        });

        return newMap;
      })
    }


    const handleNewBusinessInfoExtracted = (newInfo : SocketExtractedBusinessInfoTemplate) => {
      
      setExtractedBusinessInfoMap((prev) => {
        const newMap = new Map(prev);

        newMap.set(newInfo._id, {
          id: newInfo._id,
          key: newInfo.key,
          value: newInfo.value,
          section: newInfo.section,
          url: newInfo.url,
        });

        return newMap;
      })
    }


    const handleNewBusinessInfoErrors = (newInfo : SocketBusinessInfoErrorsTemplate) => {
      
      setBusinessInfoErrorsMap((prev) => {
        const newMap = new Map(prev);

        newMap.set(newInfo._id, {
          id: newInfo._id,
          key: newInfo.key,
          key1: newInfo.key1,
          key2: newInfo.key2,
          value: newInfo.value,
          value1: newInfo.value1,
          value2: newInfo.value2,
          url: newInfo.url,
          url1: newInfo.url1,
          url2: newInfo.url2,
          text: newInfo.text,
          found_in: newInfo.found_in,
          missing_in: newInfo.missing_in,
          error_type: newInfo.error_type,
          page_title: newInfo.page_title,
          page_url: newInfo.page_url,
        });

        return newMap;
      })
    }

    socket.on("brokenlink:deleted", handleBrokenLinkDeleted);
    socket.on("brokenlink:new", handleNewBrokenLink);
    socket.on("brokenlink:occurrence", handleBrokenOccurrence);
    socket.on("externallink:new", handleNewExternalLink);
    socket.on("externallink:occurrence", handleExternalOccurrence);
    socket.on("warningWord:new", handleNewWarningWord);
    socket.on("bannedWord:new", handleNewBannedWord);
    socket.on("businessInfo:new", handleNewBusinessInfo);
    socket.on("businessInfoExtracted:new", handleNewBusinessInfoExtracted);
    socket.on("businessInfoError:new", handleNewBusinessInfoErrors);

    return () => {
      socket.emit("leave", { room: `scan-${scanId}` });
      socket.off("brokenlink:deleted", handleBrokenLinkDeleted);
      socket.off("brokenlink:new", handleNewBrokenLink);
      socket.off("brokenlink:occurrence", handleBrokenOccurrence);
      socket.off("externallink:new", handleNewExternalLink);
      socket.off("externallink:occurrence", handleExternalOccurrence);
      socket.off("warningWord:new", handleNewWarningWord);
      socket.off("bannedWord:new", handleNewBannedWord);

    };
  }, [scanId, scanRunning, session?.user, sortedFeatures.BrokenLinks.status, sortedFeatures.ProductsDescription.status, sortedFeatures.BusinessInfo.status]);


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


  

  useEffect(() => {

    if (sortedFeatures.BrokenLinks.status !== "running") {
      if (prevBrokenLinksStatus.current === "running") {
        setIsLoadingLinks(true);
        const params = new URLSearchParams();
        params.set("page", "1");
        const getShopifyId =
          scan.shopifyId == null ||
          scan.shopifyId == undefined ||
          scan.shopifyId.length <= 0
            ? true
            : false;
        params.set("getShopifyId", getShopifyId ? "true" : "false");
        selectedTypes.forEach((type) => params.append("type", type));
        try {
          axios
            .get<ScanApiResponse>(
              `/api/get-scan/${scanId}?${params.toString()}`
            )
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
        } catch {}
      }
    }
    else{
      if(prevBrokenLinksStatus.current !== "running"){
        setLinksMap(new Map<string, CombinedLink>());
      }
    }

    if (sortedFeatures.ProductsDescription.status !== "running") {
      if (prevProductsDescriptionStatus.current === "running") {
        setIsLoadingWords(true);
        const params = new URLSearchParams();
        params.set("page", "1");
        const getShopifyId =
          scan.shopifyId == null ||
          scan.shopifyId == undefined ||
          scan.shopifyId.length <= 0
            ? true
            : false;
        params.set("getShopifyId", getShopifyId ? "true" : "false");
        selectedBannedWordTypes.forEach((type) =>
          params.append("wordsType", type)
        );
        try {
          axios
            .get<ScanApiResponse>(
              `/api/get-scan/${scanId}?${params.toString()}`
            )
            .then((res) => {
              const localBannedWordMap = new Map<string, BannedWordTemplate>();
              const localWarningWordsMap = new Map<
                string,
                WarningWordTemplate
              >();

              res.data.bannedWords.forEach((words) => {
                localBannedWordMap.set(words.id, {
                  id: words.id,
                  url: words.url,
                  title: words.title,
                  resourceType: words.resourceType,
                  resourceId: words.resourceId,
                  productId: words.productId, //words && words.productId && words.productId != null ? words.productId : words.resourceId,
                  bannedWords: words.bannedWords,
                });
              });

              res.data.warningWords.forEach((words) => {
                localWarningWordsMap.set(words.id, {
                  id: words.id,
                  url: words.url,
                  title: words.title,
                  resourceType: words.resourceType,
                  resourceId: words.resourceId,
                  productId: words.productId, //words && words.productId && words.productId != null ? words.productId : words.resourceId,
                  warningWords: words.warningWords,
                });
              });

              if (getShopifyId) {
                scan.shopifyId = res.data.shopifyId;
              }

              setBannedWordsMap(localBannedWordMap);
              setWarningWordsMap(localWarningWordsMap);
            })
            .finally(() => setIsLoadingWords(false));
        } catch {}
      }
    }
    else{
      if(prevProductsDescriptionStatus.current!== "running"){
        setBannedWordsMap(new Map<string, BannedWordTemplate>());
        setWarningWordsMap(new Map<string, WarningWordTemplate>());
      }
    }


    if (sortedFeatures.BusinessInfo.status !== "running") {
      if (prevBusinessInfoStatus.current === "running") {
        setIsLoadingBusinessInfo(true);
        const params = new URLSearchParams();
        params.set("page", "1");
        const getShopifyId =
          scan.shopifyId == null ||
          scan.shopifyId == undefined ||
          scan.shopifyId.length <= 0
            ? true
            : false;
        params.set("getShopifyId", getShopifyId ? "true" : "false");
        selectedBusinessInfoTypes.forEach((type) =>
          params.append("infoType", type)
        );
        params.append("infoType", "errors")
        try {
          axios
            .get<ScanApiResponse>(
              `/api/get-scan/${scanId}?${params.toString()}`
            )
            .then((res) => {
              const localBusinessInfoMap = new Map<string, BusinessInfoTemplate>();
              const localExtractedBusinessInfoMap = new Map<string, ExtractedBusinessInfoTemplate>();
              const localBusinessInfoErrorsMap = new Map<string, BusinessInfoErrorsTemplate>();
              
              if(res.data.businessInfo){
                res.data.businessInfo.forEach((info) => {
                  localBusinessInfoMap.set(info.id, {
                    id: info.id,
                    key: info.key,
                    value: info.value,
                  });
                });
              }

              if(res.data.extractedBusinessInfo){
                res.data.extractedBusinessInfo.forEach((info) => {
                  localExtractedBusinessInfoMap.set(info.id, {
                    id: info.id,
                    url: info.url,
                    section: info.section,
                    key: info.key,
                    value: info.value,
                  });
                });
              }

              if(res.data.businessInfoErrors){
                res.data.businessInfoErrors.forEach((info) => {
                  localBusinessInfoErrorsMap.set(info.id, {
                    id: info.id,
                    url: info.url,
                    url1: info.url1,
                    url2: info.url2,
                    page_url: info.page_url,
                    key: info.key,
                    key1: info.key1,
                    key2: info.key2,
                    value: info.value,
                    value1: info.value1,
                    value2: info.value2,
                    found_in: info.found_in,
                    missing_in: info.missing_in,
                    text: info.text,
                    page_title: info.page_title,
                    error_type: info.error_type,
                  });
                });
              }

              if (getShopifyId) {
                scan.shopifyId = res.data.shopifyId;
              }

              setBusinessInfoMap(localBusinessInfoMap);
              setExtractedBusinessInfoMap(localExtractedBusinessInfoMap);
              setBusinessInfoErrorsMap(localBusinessInfoErrorsMap);
            })
            .finally(() => setIsLoadingBusinessInfo(false));
        } catch {}
      }
    }
    else{
      if(prevBusinessInfoStatus.current!== "running"){
        setBusinessInfoMap(new Map<string, BusinessInfoTemplate>());
        setExtractedBusinessInfoMap(new Map<string, ExtractedBusinessInfoTemplate>());
        setBusinessInfoErrorsMap(new Map<string, BusinessInfoErrorsTemplate>());
      }
    }

    prevBrokenLinksStatus.current = "" + sortedFeatures.BrokenLinks.status;
    prevProductsDescriptionStatus.current = "" + sortedFeatures.ProductsDescription.status;
    prevBusinessInfoStatus.current = "" + sortedFeatures.BusinessInfo.status;

  }, [sortedFeatures, scan, scanId, selectedBannedWordTypes, selectedTypes, selectedBusinessInfoTypes]);



  // useEffect(() => {
  //   if(isLoadingLinks && isLoadingWords && isLoadingBusinessInfo){
  //     setIsLoading(false);
  //   }
  // }, [isLoadingLinks, isLoadingWords, isLoadingBusinessInfo])


  useEffect(() => {
    selectedBannedWordTypesRef001.current = selectedBannedWordTypes
    selectedTypesRef001.current = selectedTypes
  }, [selectedTypes, selectedBannedWordTypes])

  // useEffect(() => {
  //   console.log("\n\n\n")
  //   warningWordsMap.forEach((value, key) => {
  //     console.log("Warning Word : " + JSON.stringify(value))
  //   })
  // }, [warningWordsMap])


  async function scrollToTopOfBrokenLinks() {
    await new Promise((resolve) => setTimeout(resolve, 120));
    tableRowRef_BrokenLinks.current?.scrollIntoView({ behavior: "smooth" });
  }

  async function scrollToTopOfBannedWords() {
    await new Promise((resolve) => setTimeout(resolve, 120));
    tableRowRef_BannedWords.current?.scrollIntoView({ behavior: "smooth" });
  }

  async function scrollToTopOfBusinessInfo() {
    await new Promise((resolve) => setTimeout(resolve, 120));
    tableRowRef_BusinessInfo.current?.scrollIntoView({ behavior: "smooth" });
  }

  useEffect(() => {
    if (isCollapsedBrokenLinks == false) {
      setIsCollapsedBannedWords(true);
      setIsCollapsedBusinessInfo(true);
      scrollToTopOfBrokenLinks();
    } else {
    }
  }, [isCollapsedBrokenLinks]);

  useEffect(() => {
    if (isCollapsedBannedWords == false) {
      setIsCollapsedBrokenLinks(true);
      setIsCollapsedBusinessInfo(true);
      scrollToTopOfBannedWords();
    } else {
    }
  }, [isCollapsedBannedWords]);

  useEffect(() => {
    if(isCollapsedBusinessInfo == false){
      setIsCollapsedBrokenLinks(true);
      setIsCollapsedBannedWords(true);
      scrollToTopOfBusinessInfo();
    } else {

    }
  }, [isCollapsedBusinessInfo])

  useEffect(() => {
    if (showBrokenLinks) {
      if (!selectedTypes.includes("broken")) {
        setSelectedTypes((prevTypes) => [...prevTypes, "broken"]);
      }
    } else {
      if (selectedTypes.includes("broken")) {
        setSelectedTypes(selectedTypes.filter((type) => type !== "broken"));
      }
    }
  }, [showBrokenLinks, selectedTypes]);

  useEffect(() => {
    if (showExternalLinks) {
      if (!selectedTypes.includes("external")) {
        setSelectedTypes((prevTypes) => [...prevTypes, "external"]);
      }
    } else {
      if (selectedTypes.includes("external")) {
        setSelectedTypes(selectedTypes.filter((type) => type !== "external"));
      }
    }
  }, [showExternalLinks, selectedTypes]);

  useEffect(() => {
    if (showUnauthorizedLinks) {
      if (!selectedTypes.includes("unauthorized")) {
        setSelectedTypes((prevTypes) => [...prevTypes, "unauthorized"]);
      }
    } else {
      if (selectedTypes.includes("unauthorized")) {
        setSelectedTypes(
          selectedTypes.filter((type) => type !== "unauthorized")
        );
      }
    }
  }, [showUnauthorizedLinks, selectedTypes]);

  useEffect(() => {
    if (showOtherLinks) {
      if (!selectedTypes.includes("other")) {
        setSelectedTypes((prevTypes) => [...prevTypes, "other"]);
      }
    } else {
      if (selectedTypes.includes("other")) {
        setSelectedTypes(selectedTypes.filter((type) => type !== "other"));
      }
    }
  }, [showOtherLinks, selectedTypes]);

  useEffect(() => {
    if (showBannedWords) {
      if (!selectedBannedWordTypes.includes("banned")) {
        setSelectedBannedWordTypes((prevTypes) => [...prevTypes, "banned"]);
      }
    } else {
      if (selectedBannedWordTypes.includes("banned")) {
        setSelectedBannedWordTypes(
          selectedBannedWordTypes.filter((type) => type !== "banned")
        );
      }
    }
  }, [showBannedWords, selectedBannedWordTypes]);

  useEffect(() => {
    if (showWarningWords) {
      if (!selectedBannedWordTypes.includes("warning")) {
        setSelectedBannedWordTypes((prevTypes) => [...prevTypes, "warning"]);
      }
    } else {
      if (selectedBannedWordTypes.includes("warning")) {
        setSelectedBannedWordTypes(
          selectedBannedWordTypes.filter((type) => type !== "warning")
        );
      }
    }
  }, [showWarningWords, selectedBannedWordTypes]);

  useEffect(() => {
    if (showInsertedBusinessInfo) {
      if (!selectedBusinessInfoTypes.includes("inserted")) {
        setSelectedBusinessInfoTypes((prevTypes) => [...prevTypes, "inserted"]);
      }
    } else {
      if (selectedBusinessInfoTypes.includes("inserted")) {
        setSelectedBusinessInfoTypes(
          selectedBusinessInfoTypes.filter((type) => type !== "inserted")
        );
      }
    }
  }, [showInsertedBusinessInfo, selectedBusinessInfoTypes]);

  useEffect(() => {
    if (showExtractedBusinessInfo) {
      if (!selectedBusinessInfoTypes.includes("extracted")) {
        setSelectedBusinessInfoTypes((prevTypes) => [...prevTypes, "extracted"]);
      }
    } else {
      if (selectedBusinessInfoTypes.includes("extracted")) {
        setSelectedBusinessInfoTypes(
          selectedBusinessInfoTypes.filter((type) => type !== "extracted")
        );
      }
    }
  }, [showExtractedBusinessInfo, selectedBusinessInfoTypes]);

  useEffect(() => {
    if (showValueMismatchBusinessErrors) {
      if (!selectedBusinessInfoTypes.includes("valueMismatch")) {
        setSelectedBusinessInfoTypes((prevTypes) => [...prevTypes, "valueMismatch"]);
      }
    } else {
      if (selectedBusinessInfoTypes.includes("valueMismatch")) {
        setSelectedBusinessInfoTypes(
          selectedBusinessInfoTypes.filter((type) => type !== "valueMismatch")
        );
      }
    }
  }, [showValueMismatchBusinessErrors, selectedBusinessInfoTypes]);

  useEffect(() => {
    if (showKeyMismatchBusinessErrors) {
      if (!selectedBusinessInfoTypes.includes("keyMismatch")) {
        setSelectedBusinessInfoTypes((prevTypes) => [...prevTypes, "keyMismatch"]);
      }
    } else {
      if (selectedBusinessInfoTypes.includes("keyMismatch")) {
        setSelectedBusinessInfoTypes(
          selectedBusinessInfoTypes.filter((type) => type !== "keyMismatch")
        );
      }
    }
  }, [showKeyMismatchBusinessErrors, selectedBusinessInfoTypes]);
// (["inserted", "extracted", "mismatch", "keyMismatch", "valueMismatch", "missingInfo", "linkMismatch", "linkTextMismatch"])
  useEffect(() => {
    if (showLinkMismatchBusinessErrors) {
      if (!selectedBusinessInfoTypes.includes("linkMismatch")) {
        setSelectedBusinessInfoTypes((prevTypes) => [...prevTypes, "linkMismatch"]);
      }
    } else {
      if (selectedBusinessInfoTypes.includes("linkMismatch")) {
        setSelectedBusinessInfoTypes(
          selectedBusinessInfoTypes.filter((type) => type !== "linkMismatch")
        );
      }
    }
  }, [showLinkMismatchBusinessErrors, selectedBusinessInfoTypes]);

  useEffect(() => {
    if (showLinkTextMismatchBusinessErrors) {
      if (!selectedBusinessInfoTypes.includes("linkTextMismatch")) {
        setSelectedBusinessInfoTypes((prevTypes) => [...prevTypes, "linkTextMismatch"]);
      }
    } else {
      if (selectedBusinessInfoTypes.includes("linkTextMismatch")) {
        setSelectedBusinessInfoTypes(
          selectedBusinessInfoTypes.filter((type) => type !== "linkTextMismatch")
        );
      }
    }
  }, [showLinkTextMismatchBusinessErrors, selectedBusinessInfoTypes]);

  useEffect(() => {
    if (showMissingBusinessInfo) {
      if (!selectedBusinessInfoTypes.includes("missingInfo")) {
        setSelectedBusinessInfoTypes((prevTypes) => [...prevTypes, "missingInfo"]);
      }
    } else {
      if (selectedBusinessInfoTypes.includes("missingInfo")) {
        setSelectedBusinessInfoTypes(
          selectedBusinessInfoTypes.filter((type) => type !== "missingInfo")
        );
      }
    }
  }, [showMissingBusinessInfo, selectedBusinessInfoTypes]);

  useEffect(() => {
    if (validateAll) {
      setValidateBrokenLinks(true);
      setValidateBannedWords(true);
    } else {
      if (validateBrokenLinks && validateBannedWords) {
        setValidateBrokenLinks(false);
        setValidateBannedWords(false);
      }
    }
  }, [validateAll, validateBannedWords, validateBrokenLinks]);

  useEffect(() => {
    if (validateBrokenLinks && validateBannedWords) {
      setValidateAll(true);
    } else {
      setValidateAll(false);
    }
  }, [validateBrokenLinks, validateBannedWords]);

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

  const filteredBannedWords = useMemo(() => {
    const wordsTypes: BannedWordTypeTemplate[] = [];
    const banned_arr = Array.from(bannedWordsMap.values());
    const warning_arr = Array.from(warningWordsMap.values());

    if (selectedBannedWordTypes.includes("banned")) {
      for (let i = 0; i < banned_arr.length; i++) {
        if (banned_arr[i].bannedWords.length > 0) {
          wordsTypes.push({
            id: banned_arr[i].id,
            url: banned_arr[i].url,
            title: banned_arr[i].title,
            resourceType: banned_arr[i].resourceType,
            resourceId: banned_arr[i].resourceId,
            productId: banned_arr[i].productId, //banned_arr[i] && banned_arr[i].productId && banned_arr[i].productId != null ? banned_arr[i].productId : banned_arr[i].resourceId,
            action: "fix",
            words: banned_arr[i].bannedWords,
          });
        }
      }
    }

    if (selectedBannedWordTypes.includes("warning")) {
      for (let i = 0; i < warning_arr.length; i++) {
        if (warning_arr[i].warningWords.length > 0) {
          wordsTypes.push({
            id: warning_arr[i].id,
            url: warning_arr[i].url,
            title: warning_arr[i].title,
            resourceType: warning_arr[i].resourceType,
            resourceId: warning_arr[i].resourceId,
            productId: warning_arr[i].productId, //warning_arr[i] && warning_arr[i].productId && warning_arr[i].productId != null ? warning_arr[i].productId : warning_arr[i].resourceId,
            action: "warning",
            words: warning_arr[i].warningWords,
          });
        }
      }
    }

    return wordsTypes;
  }, [bannedWordsMap, warningWordsMap, selectedBannedWordTypes]);

  const visibleBannedWords = useMemo(() => {
    return filteredBannedWords.slice(
      limit * (bannedWordsPage - 1),
      limit * bannedWordsPage
    );
  }, [filteredBannedWords, bannedWordsPage]);

  const filteredBusinessInfo = useMemo(() => {
    const businessInfoTypes : BusinessInfoTypeTemplate[] = []
    const businessInfo = Array.from(businessInfoMap.values())
    const extractedBusinessInfo = Array.from(extractedBusinessInfoMap.values())
    const businessInfoErrors = Array.from(businessInfoErrorsMap.values())

    // ["inserted", "extracted", "mismatch", "keyMismatch", "valueMismatch", "missingInfo"]
    if (selectedBusinessInfoTypes.includes("inserted")) {
      for (let i = 0; i < businessInfo.length; i++) {
        businessInfoTypes.push({
          id: businessInfo[i].id,
          type: "inserted",
          action: "NA",
          info: businessInfo[i].key + " : " + businessInfo[i].value,
          sources: ["User"]
        })
      }
    }

    if (selectedBusinessInfoTypes.includes("extracted")) {
      
      for (let i = 0; i < extractedBusinessInfo.length; i++) {
        const obj = {
          id: extractedBusinessInfo[i].id,
          type: "extracted",
          action: "NA",
          info: extractedBusinessInfo[i].key + " : " + extractedBusinessInfo[i].value,
          sources: [extractedBusinessInfo[i].section + " :: " + extractedBusinessInfo[i].url]
        };

        let found = false
  
        for(let i = 0; i < businessInfoTypes.length; i++){
          if(businessInfoTypes[i].info === obj.info && businessInfoTypes[i].type === obj.type){
            found = true;
            businessInfoTypes[i].sources.push(obj.sources[0]);
            break;
          }
        }

        if(found === false){
          businessInfoTypes.push(obj);
        }
      }
    }

    if (selectedBusinessInfoTypes.includes("valueMismatch")) {
      
      for (let i = 0; i < businessInfoErrors.length; i++) {
        if(businessInfoErrors[i].error_type === "different_value"){
        
          const obj = {
            id: businessInfoErrors[i].id,
            type: "value-Mismatch",
            action: "fix",
            info: businessInfoErrors[i].key + " : " + businessInfoErrors[i].value1 + "\n" + businessInfoErrors[i].key + " : " + businessInfoErrors[i].value2,
            sources: [businessInfoErrors[i].page_url || ""]
          };

          let found = false
    
          for(let i = 0; i < businessInfoTypes.length; i++){
            if(businessInfoTypes[i].info === obj.info && businessInfoTypes[i].type === obj.type){
              found = true;
              businessInfoTypes[i].sources.push(obj.sources[0]);
              break;
            }
          }

          if(found === false){
            businessInfoTypes.push(obj);
          }
        }
      }
    }

    if(selectedBusinessInfoTypes.includes("linkMismatch")){
      for (let i = 0; i < businessInfoErrors.length; i++) {
        if(businessInfoErrors[i].error_type === "link_link"){
        
          const obj = {
            id: businessInfoErrors[i].id,
            type: "link-Mismatch",
            action: "fix",
            info: businessInfoErrors[i].url1 + "\n" + businessInfoErrors[i].url2,
            sources: [businessInfoErrors[i].page_url || ""]
          };

          let found = false
    
          for(let i = 0; i < businessInfoTypes.length; i++){
            if(businessInfoTypes[i].info === obj.info && businessInfoTypes[i].type === obj.type){
              found = true;
              businessInfoTypes[i].sources.push(obj.sources[0]);
              break;
            }
          }

          if(found === false){
            businessInfoTypes.push(obj);
          }
        }
      }
    }

    if(selectedBusinessInfoTypes.includes("linkTextMismatch")){
      for (let i = 0; i < businessInfoErrors.length; i++) {
        if(businessInfoErrors[i].error_type === "link_text"){
        
          const obj = {
            id: businessInfoErrors[i].id,
            type: "link-Text-Mismatch",
            action: "fix",
            info: businessInfoErrors[i].text + "\n" + businessInfoErrors[i].url,
            sources: [businessInfoErrors[i].page_url || ""]
          };

          let found = false
    
          for(let i = 0; i < businessInfoTypes.length; i++){
            if(businessInfoTypes[i].info === obj.info && businessInfoTypes[i].type === obj.type){
              found = true;
              businessInfoTypes[i].sources.push(obj.sources[0]);
              break;
            }
          }

          if(found === false){
            businessInfoTypes.push(obj);
          }
        }
      }
    }


    if(selectedBusinessInfoTypes.includes("keyMismatch")){
      for (let i = 0; i < businessInfoErrors.length; i++) {
        if(businessInfoErrors[i].error_type === "different_key"){
        
          const obj = {
            id: businessInfoErrors[i].id,
            type: "key-Mismatch",
            action: "warning",
            info: businessInfoErrors[i].key1 + " : " + businessInfoErrors[i].value + "\n" + businessInfoErrors[i].key2 + " : " + businessInfoErrors[i].value,
            sources: [businessInfoErrors[i].page_url || ""]
          };

          let found = false
    
          for(let i = 0; i < businessInfoTypes.length; i++){
            if(businessInfoTypes[i].info === obj.info && businessInfoTypes[i].type === obj.type){
              found = true;
              businessInfoTypes[i].sources.push(obj.sources[0]);
              break;
            }
          }

          if(found === false){
            businessInfoTypes.push(obj);
          }
        }
      }
    }


    if(selectedBusinessInfoTypes.includes("missingInfo")){
      for (let i = 0; i < businessInfoErrors.length; i++) {
        if(businessInfoErrors[i].error_type === "missing_info"){
        
          const obj = {
            id: businessInfoErrors[i].id,
            type: "Missing",
            action: "warning",
            info: businessInfoErrors[i].key + " : " + businessInfoErrors[i].value,
            sources: [businessInfoErrors[i].missing_in + " : " + businessInfoErrors[i].page_url || ""]
          };

          let found = false
    
          for(let i = 0; i < businessInfoTypes.length; i++){
            if(businessInfoTypes[i].info === obj.info && businessInfoTypes[i].type === obj.type){
              found = true;
              businessInfoTypes[i].sources.push(obj.sources[0]);
              break;
            }
          }

          if(found === false){
            businessInfoTypes.push(obj);
          }
        }
      }
    }

    

    return businessInfoTypes;

  }, [businessInfoMap, extractedBusinessInfoMap, businessInfoErrorsMap, selectedBusinessInfoTypes]);

  const visibleBusinessInfos = useMemo(() => {
    return filteredBusinessInfo.slice(
      limit * (businessInfoPage - 1),
      limit * businessInfoPage
    );
  }, [filteredBusinessInfo, businessInfoPage])

  const pagination = getPagination(
    page,
    Math.ceil(filteredLinks.length / limit)
  );
  const bannedWordsPagination = getPagination(
    bannedWordsPage,
    Math.ceil(filteredBannedWords.length / limit)
  );

  const businessInfoPagination = getPagination(
    businessInfoPage,
    Math.ceil(filteredBusinessInfo.length / limit)
  )



  // This Section has been cutted out from the return statement it should be directly inside the parent div
  // <div className="flex flex-wrap justify-between items-center mb-4 gap-4 p-2 bg-background rounded-2xl">
  //       {/* Left: Filter and Stats */}
  //       <div className="flex items-center gap-6 flex-wrap">
  //         {/* Filter */}
  //         <div className="flex items-center gap-2">
  //           <label className="text-sm font-medium">Filter:</label>
  //           <DropdownMenu>
  //             <DropdownMenuTrigger asChild>
  //               <Button variant="outline" size="sm">
  //                 {selectedTypes.length > 0
  //                   ? `Showing: ${selectedTypes.join(", ")}`
  //                   : "Filter by Type"}
  //               </Button>
  //             </DropdownMenuTrigger>
  //             <DropdownMenuContent className="w-56" align="start">
  //               {["broken", "external", "unauthorized", "others"].map(
  //                 (type) => (
  //                   <DropdownMenuCheckboxItem
  //                     key={type}
  //                     checked={selectedTypes.includes(type)}
  //                     onCheckedChange={(checked) => {
  //                       setSelectedTypes((prev) =>
  //                         checked
  //                           ? [...prev, type]
  //                           : prev.filter((t) => t !== type)
  //                       );
  //                       setPage(1);
  //                       setIsLoading(true);
  //                     }}
  //                     onSelect={(e) => e.preventDefault()}
  //                   >
  //                     {type.charAt(0).toUpperCase() + type.slice(1)}
  //                   </DropdownMenuCheckboxItem>
  //                 )
  //               )}
  //             </DropdownMenuContent>
  //           </DropdownMenu>
  //         </div>

  //         {/* Stats */}
  //         <div className="flex flex-wrap gap-3 text-sm">
  //           <span>
  //             Found{" "}
  //             <span className="text-destructive font-bold">{stats.broken}</span>{" "}
  //             Broken,{" "}
  //             <span className="text-yellow-500 font-bold">
  //               {stats.external}
  //             </span>{" "}
  //             External, and{" "}
  //             <span className="text-yellow-500 font-bold">
  //               {stats.unauthorized}
  //             </span>{" "}
  //             Unauthorized, and{" "}
  //             <span className="text-yellow-500 font-bold">{stats.bannedWord}</span> Banned Word
  //           </span>
  //         </div>
  //       </div>

  //       {/* Right: Actions */}
  // <div className="flex items-center gap-2">
  //   <Button
  //     variant="secondary"
  //     size="sm"
  //     className="text-primary"
  //     disabled={scan.validating as boolean}
  //     onClick={async () => {
  //       try {
  //         const res = await fetch(
  //           `/api/get-scan/${scan.id}?type=broken&errorCode=404&all=true`
  //         );
  //         const data = await res.json();

  //         const allBroken404 = data.links || [];

  //         if (allBroken404.length === 0) {
  //           toast.warning("No 404 links to revalidate");
  //           return;
  //         }

  //         const payload: RevalidatePayload = {
  //           links: allBroken404.map((link: CombinedLinkResponse) => ({
  //             id: link.id,
  //             brokenUrl: link.url,
  //             pageUrls: link.occurrences.map((o) => o.pageUrl),
  //           })),
  //           store_name: scan.storeName,
  //           user_id: scan.userId,
  //         };

  //         const revalidateRes = await fetch(
  //           `${BACKEND_URL}/revalidate-fix/${scan.id}`,
  //           {
  //             method: "POST",
  //             headers: { "Content-Type": "application/json" },
  //             body: JSON.stringify(payload),
  //           }
  //         );

  //         if (revalidateRes.ok) {
  //           toast.success("Revalidation started for all 404 links");
  //         } else {
  //           toast.error("Failed to revalidate 404 links");
  //         }
  //       } catch (err) {
  //         console.error(err);
  //         toast.error("Something went wrong");
  //       }
  //     }}
  //   >
  //     Validate Fix
  //   </Button>

  //   {visibleLinks.length > 0 && (
  //     <Button variant="ghost" size="sm" onClick={handleDownloadCSV}>
  //       <Download className="!h-8 !w-8 text-primary" />
  //     </Button>
  //   )}
  // </div>
  //     </div>

  //REGION upper table validate fix
  // <Table>{/*Validate Fix Table*/}
  //       <TableHeader>
  //         <TableRow>
  //           <TableCell>
  //             <Button
  //               variant="secondary"
  //               size="sm"
  //               className="text-primary"
  //               disabled={scan.validating as boolean}
  //               onClick={async () => {
  //                 try {

  //                   toast.success("Sending Revalidation Request...");

  //                   var url_query = ""

  //                   var payload: RevalidatePayload = {
  //                     links: [],
  //                     descriptions: [],
  //                     store_name: scan.storeName,
  //                     user_id: scan.userId,
  //                   };

  //                   if(validateBrokenLinks){
  //                     var extras = "type=broken";
  //                     if(url_query == ""){url_query = extras}
  //                     else{url_query += "&" + extras}
  //                   }

  //                   if(validateBannedWords){
  //                     var extras = "wordsType=banned&wordsType=warning"
  //                     if(url_query == ""){url_query = extras}
  //                     else{url_query += "&" + extras}
  //                   }

  //                   if(url_query == "" || url_query.length <= 0){
  //                     toast.warning("Please select an error type to revalidate")
  //                     return
  //                   }

  //                   const res = await fetch(
  //                     `/api/get-scan/${scan.id}?${url_query}`
  //                   );
  //                   const data = await res.json();

  //                   if(validateBrokenLinks){
  //                     const allBroken404 = data.links || [];

  //                     if (allBroken404.length === 0) {
  //                       toast.warning("No 404 links to revalidate");
  //                       return;
  //                     }

  //                     payload.links = allBroken404.map((link: CombinedLinkResponse) => ({
  //                       id: link.id,
  //                       brokenUrl: link.url,
  //                       pageUrls: link.occurrences.map((o) => o.pageUrl),
  //                     }))
  //                   }

  //                   if(validateBannedWords){
  //                     const allBannedDescriptions = data.bannedWords || [];
  //                     const allWarningDescription = data.warningWords || [];

  //                     if (allBannedDescriptions.length === 0 && allWarningDescription.length === 0) {
  //                       toast.warning("No descriptions to revalidate");
  //                       return;
  //                     }

  //                     allBannedDescriptions.forEach((words: { id: any; url: any; }) => {
  //                       payload.descriptions.push({
  //                         id: words.id,
  //                         url: words.url,
  //                       })
  //                     })

  //                     allWarningDescription.forEach((words: { id: any; url: any; }) => {
  //                       payload.descriptions.push({
  //                         id: words.id,
  //                         url: words.url,
  //                       })
  //                     })

  //                     // payload.descriptions = allBannedDescriptions.map((description: BannedWordTemplate) => ({
  //                     //   id: description.id,
  //                     //   url: description.url,
  //                     // }))
  //                   }

  //                   // const payload: RevalidatePayload = {
  //                   //   links: allBroken404.map((link: CombinedLinkResponse) => ({
  //                   //     id: link.id,
  //                   //     brokenUrl: link.url,
  //                   //     pageUrls: link.occurrences.map((o) => o.pageUrl),
  //                   //   })),
  //                   //   descriptions: [],
  //                   //   store_name: scan.storeName,
  //                   //   user_id: scan.userId,
  //                   // };

  //                   const revalidateRes = await fetch(
  //                     `${BACKEND_URL}/revalidate-fix/${scan.id}`,
  //                     {
  //                       method: "POST",
  //                       headers: { "Content-Type": "application/json" },
  //                       body: JSON.stringify(payload),
  //                     }
  //                   );

  //                   if (revalidateRes.ok) {
  //                     toast.success("Revalidation started...");
  //                   } else {
  //                     toast.error("Failed to revalidate");
  //                   }
  //                 } catch (err) {
  //                   console.error(err);
  //                   toast.error("Something went wrong");
  //                 }
  //               }}
  //             >
  //               Validate Fix
  //             </Button>
  //           </TableCell>
  //           <TableCell className="w-[1200px]" align="left">
  //             <label style={{marginLeft:"20px", marginRight:"20px"}}><input type="checkbox" checked={validateAll} onChange={(e) => {setValidateAll(e.target.checked)}}></input>&nbsp;All</label>
  //             <label style={{marginLeft:"20px", marginRight:"20px"}}><input type="checkbox" checked={validateBrokenLinks} onChange={(e) => {setValidateBrokenLinks(e.target.checked)}}></input>&nbsp;Broken / External Links</label>
  //             <label style={{marginLeft:"20px", marginRight:"20px"}}><input type="checkbox" checked={validateBannedWords} onChange={(e) => {setValidateBannedWords(e.target.checked)}}></input>&nbsp;Products Description</label>
  //           </TableCell>
  //           <TableCell>
  //             <Button variant="ghost" size="sm" onClick={handleDownloadCSV}>
  //               <Download className="!h-8 !w-8 text-primary" />
  //             </Button>
  //           </TableCell>
  //           </TableRow>
  //         </TableHeader>
  //     </Table>
  //endregion

  return (
    <div className="bg-sidebar rounded-xl p-2">
      {/*<hr style={{width:"inherit", height:"3px", backgroundColor:"#1e6439"}}></hr>*/}
      <Table>
        {/*Headre Table*/}
        <TableHeader>
          <TableRow ref={tableRowRef_BrokenLinks}
            onClick={() => setIsCollapsedBrokenLinks(!isCollapsedBrokenLinks)}
            style={{ cursor: "pointer" }}
          >
            <TableHead
              className="featureArrow"
              style={{
                textAlign: "right",
                marginRight: "0px",
                paddingRight: "0px",
              }}
            >
              {/* 2️⃣ Toggle collapse state on button click */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setIsCollapsedBrokenLinks(!isCollapsedBrokenLinks)
                } // 👈 toggles isCollapsed
              >
                {isCollapsedBrokenLinks ? (
                  <>
                    <ChevronDown className="w-4 h-4 hover:bg-transparent"></ChevronDown>
                    {/*Show*/}
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-4 h-4 hover:bg-transparent"></ChevronUp>
                    {/*Hide*/}
                  </>
                )}{" "}
                {/* 👈 button text changes based on state */}
              </Button>
            </TableHead>
            <TableHead
              align="left"
              className="featureName"
              style={{
                textAlign: "left",
                marginLeft: "0px",
                paddingLeft: "0px",
              }}
            >
              Broken / External Links
            </TableHead>
            <TableHead
              align="left"
              className="featureErrors"
              style={{ textAlign: "left", color: "white" }}
            >
              {sortedFeatures.BrokenLinks.errors}&nbsp;Errors&nbsp;&nbsp;&nbsp;
              {sortedFeatures.BrokenLinks.warnings}&nbsp;Warnings
            </TableHead>
            <TableHead
              className="featureScans"
              style={{ textAlign: "left", color: "white" }}
            >
              {sortedFeatures.BrokenLinks.scans || 0}{" "}
              {sortedFeatures.BrokenLinks.scans === 1 ? "Scan" : "Scans"}
            </TableHead>
            <TableHead className="featureLastScaned" style={{ textAlign: "left", color: "white" }}>
            {sortedFeatures.BrokenLinks.lastScaned &&
              new Date(
                sortedFeatures.BrokenLinks.lastScaned
              ).getMilliseconds() > 0 ? (
                <> Last Scanned {" "} {new Date(
                    sortedFeatures.BrokenLinks.lastScaned
                  ).toLocaleString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: false,
                  })}
                </>
              ) : (
                <div style={{width:"200px", textAlign:"center"}}> - </div>
              )}
            </TableHead>
            <TableHead className="featureStatus">
              {sortedFeatures.BrokenLinks.status === "running" ||
                sortedFeatures.BrokenLinks.status === "queued" ? (
                  <div className="flex items-center text-primary justify-center">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    &nbsp; {sortedFeatures.BrokenLinks.status}...
                  </div>
                ) : sortedFeatures.BrokenLinks.scans && sortedFeatures.BrokenLinks.scans > 0 ? (
                  <div className="flex items-center gap-2 justify-center text-green-600 dark:text-green-400">
                    <CheckCircle2 className="h-5 w-5" /> &nbsp; Finished
                  </div>
                ) : (
                  <div style={{width:"100px"}}></div>
                )}
            </TableHead>
            <TableHead className="featureRescan">
              {sortedFeatures.BrokenLinks.status === "running" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="hover:!bg-transparent"
                  onClick={async (e) => {
                    e.stopPropagation();
                    try {
                      const res = await fetch(
                        `${BACKEND_URL}/stop-scan/${scan.id}`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            user_id: empersonatedUserId,
                            broken_links: true,
                            product_description: false,
                            business_information: false,
                            broken_links_feature_id:
                              sortedFeatures.BrokenLinks.id,
                            product_description_feature_id:
                              sortedFeatures.ProductsDescription.id,
                            business_information_feature_id: sortedFeatures.BusinessInfo.id,
                            
                          }),
                        }
                      );
                      if (res.ok) {
                        toast.success("Scan stopping...");
                      } 
                    } catch {
                      toast.error("Failed to stop scan");
                    }
                  }}
                >
                  <StopCircle className="text-destructive !h-6 !w-6" />
                </Button>
              ) : sortedFeatures.BrokenLinks.status === "queued" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="hover:!bg-transparent"
                  onClick={async (e) => {
                    e.stopPropagation();
                    try {
                      const res = await fetch(
                        `${BACKEND_URL}/cancel-scan/${scan.id}`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            user_id: empersonatedUserId,
                            broken_links: true,
                            product_description: false,
                            business_information: false,
                            broken_links_feature_id:
                              sortedFeatures.BrokenLinks.id,
                            product_description_feature_id:
                              sortedFeatures.ProductsDescription.id,
                            business_information_feature_id: sortedFeatures.BusinessInfo.id,
                          }),
                        }
                      );
                      if (res.ok) {
                        toast.success("Scan cancelled.");
                      }
                    } catch {
                      toast.error("Failed to cancel scan");
                    }
                  }}
                >
                  <XCircle className="text-destructive !h-6 !w-6" />
                </Button>
              ) : (
                <Button
                  id={`${scanId}-brokenRescanButton`}
                  variant={"secondary"}
                  className="hover:!bg-transparent"
                  onClick={async (e) => {
                    e.stopPropagation();
                    e.preventDefault();

                    toast.message("Starting Scan...");

                    const button = document.getElementById(`${scanId}-brokenRescanButton`) as HTMLElement;
                    button.style.display = "None";

                    try {
                      const res = await fetch(`${BACKEND_URL}/start-scan`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          url: scan.storeUrl,
                          user_id: empersonatedUserId,
                          broken_links: true,
                          product_description: false,
                          business_information: false,
                        }),
                      });
                      if (res.ok) {
                        toast.success("Rescan Started");
                      }
                    } catch {
                      toast.error("Failed To Send Rescan Request");
                    }

                    button.style.display = "inline";
                  }}
                >
                  <IconRefresh id={`${scanId}-brokenlinksRescanIcon`} className="text-primary !h-6 !w-6" />
                </Button>
              )}
            </TableHead>
            <TableHead className="featureDownload">
              <Download
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownloadCSV_BrokenLinks();
                }}
              ></Download>
            </TableHead>
          </TableRow>

          {isCollapsedBrokenLinks || isLoadingLinks ? (
          <></>
        ) : (
            <TableRow>
              <TableCell>Filters</TableCell>
              <TableCell align="left" colSpan={7}>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showBrokenLinks}
                    onChange={(e) => {
                      setShowBrokenLinks(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Broken
                </label>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showExternalLinks}
                    onChange={(e) => {
                      setShowExternalLinks(e.target.checked);
                    }}
                  ></input>
                  &nbsp;External
                </label>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showUnauthorizedLinks}
                    onChange={(e) => {
                      setShowUnauthorizedLinks(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Unauthorized
                </label>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showOtherLinks}
                    onChange={(e) => {
                      setShowOtherLinks(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Others
                </label>
              </TableCell>
            </TableRow>
        )}

          {sortedFeatures.BrokenLinks.status === "running" && (
            <TableRow>
              <TableCell colSpan={12}>
                <div className="mb-2 space-y-2 px-4">
                  <p
                    className="text-sm font-medium text-muted-foreground"
                    style={{ textAlign: "center" }}
                  >
                    Scanning in progress...
                  </p>
                  <Progress
                    value={
                      sortedFeatures.BrokenLinks.pagesFound &&
                      sortedFeatures.BrokenLinks.pagesFound > 0 &&
                      sortedFeatures.BrokenLinks.totalCrawled != null
                        ? Math.min(
                            (sortedFeatures.BrokenLinks.totalCrawled /
                              sortedFeatures.BrokenLinks.pagesFound) *
                              100,
                            100
                          )
                        : undefined
                    }
                    className="h-2 bg-white/10 [&>div]:bg-primary"
                  />
                  <div className="text-xs text-muted-foreground text-right">
                    {sortedFeatures.BrokenLinks.pagesFound &&
                    sortedFeatures.BrokenLinks.pagesFound > 0 &&
                    sortedFeatures.BrokenLinks.totalCrawled != null
                      ? `${sortedFeatures.BrokenLinks.totalCrawled} / ${
                          sortedFeatures.BrokenLinks.pagesFound
                        } pages (${Math.min(
                          Math.round(
                            (sortedFeatures.BrokenLinks.totalCrawled /
                              sortedFeatures.BrokenLinks.pagesFound) *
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

          {isCollapsedBrokenLinks ? (
            <></>
          ) : isLoadingLinks ? (
            <TableRow>
              <TableCell colSpan={8}>
            <Table>
              <TableHeader>
                <TableRow key={"Loading"}>
                  <TableCell
                    colSpan={7}
                    className="text-center py-10"
                    style={{ textAlign: "center" }}
                  >
                    <span
                      className="text-muted-foreground"
                      style={{
                        textAlign: "center",
                        display: "flex",
                        justifyContent: "center",
                      }}
                    >
                      <Loader2 className="h-5 w-5 animate-spin" />
                      &nbsp;&nbsp;Loading scan data...
                    </span>
                  </TableCell>
                </TableRow>
              </TableHeader>
            </Table>
            </TableCell>
            </TableRow>
          ) : visibleLinks.length === 0 ? (
            
            <TableRow>
              <TableCell colSpan={8}>
            <Table>
              <TableHeader>
                <TableRow key={"Empty"}>
                  <TableCell
                    colSpan={7}
                    className="text-center py-10"
                    style={{ textAlign: "center" }}
                  >
                    <span
                      className="text-muted-foreground"
                      style={{ textAlign: "center" }}
                    >
                      No Errors Detected !!
                    </span>
                  </TableCell>
                </TableRow>
              </TableHeader>
            </Table>
            </TableCell>
            </TableRow>
          ) : (
            <TableRow>
              <TableCell colSpan={8}>
            <div>
              <Table style={{ backgroundColor: "#404040", marginBottom: "30px" }}>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[10px]" />
                    <TableHead className="min-w-[100px]">Type</TableHead>
                    <TableHead className="min-w-[100px]">Action</TableHead>
                    <TableHead className="max-w-[500px]">Link</TableHead>
                    <TableHead className="min-w-[250px]">Title</TableHead>
                    <TableHead className="min-w-[100px]">Sources</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {isCollapsedBrokenLinks ? (
                    <></>
                  ) : isLoadingLinks ? (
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
                        <TableCell style={{ textAlign: "center" }}>
                          <Badge
                            variant={
                              link.action === "fix" ? "destructive" : "warning"
                            }
                          >
                            {link.action === "fix" ? "Fix" : "Warning"}
                          </Badge>
                        </TableCell>
                        <TableCell
                          className="gap-2 flex text-center text-sm justify-start"
                          style={{ overflow: "hidden" }}
                        >
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-fit w-fit shrink-0 mr-1"
                            onClick={() => copyToClipboard(link.url || "")}
                          >
                            <Copy className="!h-4 !w-4" />
                          </Button>
                          <a
                            href={link.url || ""}
                            target="_blank"
                            className="truncate link-width"
                            style={{ overflow: "hidden"}}
                          >
                            {link.url}
                          </a>
                          {/* <textarea maxLength={50}>{link.url}</textarea> */}
                        </TableCell>
                        <TableCell className="text-sm text-left">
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
                            <span className="truncate link-width">
                              {link.occurrences[0]?.pageTitle}
                            </span>
                            <Link
                              href={link.occurrences[0]?.pageUrl || "#"}
                              target="_blank"
                            >
                              <div className="justify-start inline-flex">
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
                            <span className="text-muted-foreground italic">
                              1 page
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              {!isLoadingLinks && filteredLinks.length > limit && (
                <div className="flex gap-2 mt-4 justify-center items-center">
                  {pagination.map((p, idx) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="text-muted-foreground"
                      >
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
            </div>
            
            </TableCell>
            </TableRow>
          )}




          <TableRow ref={tableRowRef_BannedWords}
            onClick={() => setIsCollapsedBannedWords(!isCollapsedBannedWords)}
            style={{ cursor: "pointer", width:"auto"}}
          >
            <TableHead
              className="featureArrow"
              style={{
                textAlign: "right",
                marginRight: "0px",
                paddingRight: "0px",
              }}
            >
              {/* 2️⃣ Toggle collapse state on button click */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setIsCollapsedBannedWords(!isCollapsedBannedWords)
                } // 👈 toggles isCollapsed
              >
                {isCollapsedBannedWords ? (
                  <>
                    <ChevronDown className="w-4 h-4"></ChevronDown>
                    {/*Show*/}
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-4 h-4"></ChevronUp>
                    {/*Hide*/}
                  </>
                )}{" "}
                {/* 👈 button text changes based on state */}
              </Button>
            </TableHead>
            <TableHead
              align="left"
              className="featureName"
              style={{
                textAlign: "left",
                marginLeft: "0px",
                paddingLeft: "0px",
              }}
            >
              Pages Text
            </TableHead>

            <TableHead
              align="left"
              className="featureErrors"
              style={{ textAlign: "left", color: "white" }}
            >
              {sortedFeatures.ProductsDescription.errors}
              &nbsp;Errors&nbsp;&nbsp;&nbsp;
              {sortedFeatures.ProductsDescription.warnings}&nbsp;Warnings
            </TableHead>
            <TableHead
              className="featureScans"
              style={{ textAlign: "left", color: "white" }}
            >
              {sortedFeatures.ProductsDescription.scans || 0}{" "}
              {sortedFeatures.ProductsDescription.scans === 1
                ? "Scan"
                : "Scans"}
            </TableHead>
            <TableHead className="featureLastScaned" style={{ textAlign: "left", color: "white" }}>
              {sortedFeatures.ProductsDescription.lastScaned &&
              new Date(
                sortedFeatures.ProductsDescription.lastScaned
              ).getMilliseconds() > 0 ? (
                <> Last Scanned {" "} {new Date(
                    sortedFeatures.ProductsDescription.lastScaned
                  ).toLocaleString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: false,
                  })}
                </>
              ) : (
                <div style={{width:"200px", textAlign:"center"}}> - </div>
              )}
            </TableHead>
            <TableHead className="featureStatus">
              {sortedFeatures.ProductsDescription.status === "running" ||
              sortedFeatures.ProductsDescription.status === "queued" ? (
                <div className="flex items-center text-primary justify-center">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  &nbsp; {sortedFeatures.ProductsDescription.status}...
                </div>
              ) : sortedFeatures.ProductsDescription.scans && sortedFeatures.ProductsDescription.scans > 0 ? (
                <div className="flex items-center gap-2 justify-center text-green-600 dark:text-green-400">
                  <CheckCircle2 className="h-5 w-5" /> &nbsp; Finished
                </div>
              ) : (
                <div style={{width:"100px"}}></div>
              )}
            </TableHead>
            <TableHead className="featureRescan">
              {sortedFeatures.ProductsDescription.status === "running" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="hover:!bg-transparent"
                  onClick={async (e) => {
                    e.stopPropagation();
                    try {
                      const res = await fetch(
                        `${BACKEND_URL}/stop-scan/${scan.id}`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            user_id: empersonatedUserId,
                            broken_links: false,
                            product_description: true,
                            business_information: false,
                            broken_links_feature_id:
                              sortedFeatures.BrokenLinks.id,
                            product_description_feature_id:
                              sortedFeatures.ProductsDescription.id,
                            business_information_feature_id: sortedFeatures.BusinessInfo.id,
                          }),
                        }
                      );
                      if (res.ok) {
                        toast.success("Scan stopping...");
                      }
                    } catch {
                      toast.error("Failed to stop scan");
                    }
                  }}
                >
                  <StopCircle className="text-destructive !h-6 !w-6" />
                </Button>
              ) : sortedFeatures.ProductsDescription.status === "queued" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="hover:!bg-transparent"
                  onClick={async (e) => {
                    e.stopPropagation();
                    try {
                      const res = await fetch(
                        `${BACKEND_URL}/cancel-scan/${scan.id}`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            user_id: empersonatedUserId,
                            broken_links: false,
                            product_description: true,
                            business_information: false,
                            broken_links_feature_id:
                              sortedFeatures.BrokenLinks.id,
                            product_description_feature_id:
                              sortedFeatures.ProductsDescription.id,
                            business_information_feature_id: sortedFeatures.BusinessInfo.id,
                          }),
                        }
                      );
                      if (res.ok) {
                        toast.success("Scan cancelled.");
                      }
                    } catch {
                      toast.error("Failed to cancel scan");
                    }
                  }}
                >
                  <XCircle className="text-destructive !h-6 !w-6" />
                </Button>
              ) : (
                <Button

                  id={`${scanId}-productRescanButton`}
                  variant={"secondary"}
                  className="hover:!bg-transparent"
                  onClick={async (e) => {
                    e.stopPropagation();
                    e.preventDefault();

                    toast.message("Starting Scan...");

                    const button = document.getElementById(`${scanId}-productRescanButton`) as HTMLElement;
                    button.style.display = "None";

                    try {
                      const res = await fetch(`${BACKEND_URL}/start-scan`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          url: scan.storeUrl,
                          user_id: empersonatedUserId,
                          broken_links: false,
                          product_description: true,
                          business_information: false
                        }),
                      });
                      if (res.ok) {
                        toast.success("Rescan Products Description Started");
                      }
                    } catch {
                      toast.error("Failed To Send Rescan Request");
                    }

                    button.style.display = "inline";
                  }}
                >
                  <IconRefresh className="text-primary !h-6 !w-6" />
                </Button>
              )}
            </TableHead>
            <TableHead className="featureDownload">
              <Download
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownloadCSV_ProductionDescription();
                }}
              ></Download>
            </TableHead>
          </TableRow>


          {sortedFeatures.ProductsDescription.status === "running" && (
            <TableRow>
              <TableCell colSpan={12}>
                <div className="mb-2 space-y-2 px-4">
                  <p
                    className="text-sm font-medium text-muted-foreground"
                    style={{ textAlign: "center" }}
                  >
                    Scanning in Progress...
                  </p>

                  <Progress
                    value={
                      sortedFeatures.ProductsDescription.pagesFound &&
                      sortedFeatures.ProductsDescription.pagesFound > 0 &&
                      sortedFeatures.ProductsDescription.totalCrawled
                        ? Math.min(
                            (sortedFeatures.ProductsDescription.totalCrawled /
                              sortedFeatures.ProductsDescription.pagesFound) *
                              100,
                            100
                          )
                        : undefined
                    }
                    className="h-2 bg-white/10 [&>div]:bg-primary"
                  />
                  <div className="text-xs text-muted-foreground text-right">
                    {sortedFeatures.ProductsDescription.pagesFound &&
                    sortedFeatures.ProductsDescription.pagesFound > 0 &&
                    sortedFeatures.ProductsDescription.totalCrawled != null
                      ? `${sortedFeatures.ProductsDescription.totalCrawled} / ${
                          sortedFeatures.ProductsDescription.pagesFound
                        } pages (${Math.min(
                          Math.round(
                            (sortedFeatures.ProductsDescription.totalCrawled /
                              sortedFeatures.ProductsDescription.pagesFound) *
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

          {isCollapsedBannedWords || isLoadingWords ? (
            <></>
          ) : (
            <TableRow>
              <TableCell>Filters</TableCell>
              <TableCell align="left">
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showBannedWords}
                    onChange={(e) => {
                      setShowBannedWords(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Banned
                </label>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showWarningWords}
                    onChange={(e) => {
                      setShowWarningWords(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Warning
                </label>
              </TableCell>
            </TableRow>
          )}

          {isCollapsedBannedWords ? (
            <></>
          ) : isLoadingWords ? (
            <TableRow>
              <TableCell colSpan={8}>
            <Table>
              <TableHeader>
                <TableRow key={"Loading"}>
                  <TableCell
                    colSpan={7}
                    className="text-center py-10"
                    style={{ textAlign: "center" }}
                  >
                    <span
                      className="text-muted-foreground"
                      style={{
                        textAlign: "center",
                        display: "flex",
                        justifyContent: "center",
                      }}
                    >
                      <Loader2 className="h-5 w-5 animate-spin" />
                      &nbsp;&nbsp;Loading scan data...
                    </span>
                  </TableCell>
                </TableRow>
              </TableHeader>
            </Table>
            </TableCell>
            </TableRow>
          ) : visibleBannedWords.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8}>
            <Table>
              <TableHeader>
                <TableRow key={"Empty"}>
                  <TableCell
                    colSpan={7}
                    className="text-center py-10"
                    style={{ textAlign: "center" }}
                  >
                    <span className="text-muted-foreground">
                      No Errors Detected !!
                    </span>
                  </TableCell>
                </TableRow>
              </TableHeader>
            </Table>
            </TableCell>
            </TableRow>
          ) : (
            <TableRow>
              <TableCell colSpan={8}>
            <>
              <Table style={{ backgroundColor: "#404040", marginBottom: "30px" }}>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[10px]" />
                    <TableHead className="min-w-[100px]">Type</TableHead>
                    <TableHead className="min-w-[100px]">Action</TableHead>
                    <TableHead className="min-w-[200px]">Link</TableHead>
                    <TableHead className="min-w-[200px]">Title</TableHead>
                    <TableHead className="max-w-[350px]">Words</TableHead>
                    <TableHead className="min-w-[100px]">Extras</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleBannedWords.map((words, i) => (
                    <TableRow key={`${words.id}-${i + bannedWordsPage}`}>
                      <TableCell>
                        {(bannedWordsPage - 1) * limit + (i + 1)}
                      </TableCell>
                      <TableCell className="capitalize">
                        {words.action === "fix" ? "Banned Word" : "Warning Word"}
                      </TableCell>
                      <TableCell
                        className="min-w-[100px]"
                        style={{ textAlign: "center" }}
                      >
                        <Badge
                          variant={
                            words.action === "fix" ? "destructive" : "warning"
                          }
                        >
                          {words.action === "fix" ? "Fix" : "Warning"}
                        </Badge>
                      </TableCell>
                      <TableCell className="gap-2 w-[350px] text-sm text-left">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-fit w-fit shrink-0 mr-1"
                          onClick={() => copyToClipboard(words.url || "")}
                        >
                          <Copy className="!h-4 !w-4" />
                        </Button>
                        <a
                          href={words.url}
                          target="_blank"
                          className="truncate max-w-[300px]"
                          style={{ maxWidth: "300px", display: "inline-block" }}
                        >
                          {words.url}
                        </a>
                      </TableCell>
                      <TableCell className="max-w-[400px] text-sm text-left">
                        <div className="flex items-center gap-2 w-full justify-start">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-fit w-fit shrink-0 mr-1"
                            onClick={() =>
                              copyToClipboard(
                                cleanTitle(words.title, scan.storeName || "") || ""
                              )
                            }
                          >
                            <Copy className="!h-4 !w-4" />
                          </Button>
                          <span className="truncate title-width">
                            {words.title}
                          </span>
                          <Link href={words.url || "#"} target="_blank">
                            <div className="justify-start inline-flex w-[20px]">
                              <Eye className="!h-4.5 !w-4.5 !hover:cursor-pointer" />
                            </div>
                          </Link>
                        </div>
                      </TableCell>
                      <TableCell
                        align="left"
                        className="max-w-[200px] text-sm min-w-[200px]"
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "start",
                            alignItems: "center",
                          }}
                        >
                          <a
                            href={words.url}
                            target="_blank"
                            style={{
                              width: "350px",
                              marginRight: "10px",
                              display: "inline-block",
                              wordWrap: "break-word", // Fix this!
                              whiteSpace: "normal", // Allow wrapping
                            }}
                          >
                            {words.words.join(", ")}
                          </a>
                          {/* <div style={{display:"inline-block"}}>
                            <Link
                              href={words.url || "#"}
                              target="_blank" style={{
                                maxWidth:"250px",
                                marginLeft:"2px",
                                marginRight:"2px"
                              }}
                            >
                              <div className="justify-end inline-flex">
                                <Eye className="!h-4.5 !w-4.5 !hover:cursor-pointer" />
                              </div>
                            </Link>
                            <Link
                              href={shopifyAdminBaseUrl + scan.shopifyId + shopifyAdminProductUrl + words.productId || "#"}
                              target="_blank" style={{
                                maxWidth:"250px",
                                marginLeft:"2px",
                                marginRight:"2px"
                              }}
                            >
                              <div className="justify-end inline-flex">
                                <Pencil className="!h-4.5 !w-4.5 !hover:cursor-pointer" />
                              </div>
                            </Link>
                          </div> */}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-around",
                          }}
                        >
                          <Link
                            href={words.url || "#"}
                            target="_blank"
                            style={{
                              maxWidth: "250px",
                              marginLeft: "2px",
                              marginRight: "2px",
                            }}
                          >
                            <div className="justify-end inline-flex">
                              <Eye className="!h-4.5 !w-4.5 !hover:cursor-pointer" />
                            </div>
                          </Link>
                          <Link
                            href={words && words.productId && words.productId !== null ? shopifyAdminBaseUrl + scan.shopifyId + shopifyAdminProductUrl + words.productId :
                                  words && words.resourceType && words.resourceType === "home" ? shopifyAdminBaseUrl + scan.shopifyId : 
                                  !words.resourceId || words.resourceId === null ? shopifyAdminBaseUrl + scan.shopifyId + "/" + words.resourceType :
                                  words && words.resourceType && words.resourceType !== null ? shopifyAdminBaseUrl + scan.shopifyId + "/" + words.resourceType + "s/" + words.resourceId :
                                  "#"}

                            // href={
                            //   shopifyAdminBaseUrl +
                            //     scan.shopifyId +
                            //     shopifyAdminProductUrl +
                            //     words.productId || "#"
                            // }
                            
                            target="_blank"
                            style={{
                              maxWidth: "250px",
                              marginLeft: "2px",
                              marginRight: "2px",
                            }}
                          >
                            <div className="justify-end inline-flex">
                              <Pencil className="!h-4.5 !w-4.5 !hover:cursor-pointer" />
                            </div>
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!isLoadingWords && filteredBannedWords.length > limit && (
                <div className="flex gap-2 mt-4 justify-center items-center">
                  {bannedWordsPagination.map((p, idx) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="text-muted-foreground"
                      >
                        ...
                      </span>
                    ) : (
                      <Button
                        key={`page-${p}`}
                        size="sm"
                        variant={p === bannedWordsPage ? "default" : "outline"}
                        onClick={() => handleBannedWordsPageChange(p as number)}
                      >
                        {p}
                      </Button>
                    )
                  )}
                </div>
              )}
            </>
            </TableCell>
            </TableRow>
          )}















          <TableRow ref={tableRowRef_BusinessInfo}
            onClick={() => setIsCollapsedBusinessInfo(!isCollapsedBusinessInfo)}
            style={{ cursor: "pointer" }}
          >
            <TableHead
              className="featureArrow"
              style={{
                textAlign: "right",
                marginRight: "0px",
                paddingRight: "0px",
              }}
            >
              {/* 2️⃣ Toggle collapse state on button click */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setIsCollapsedBusinessInfo(!isCollapsedBusinessInfo)
                } // 👈 toggles isCollapsed
              >
                {isCollapsedBusinessInfo ? (
                  <>
                    <ChevronDown className="w-4 h-4 hover:bg-transparent"></ChevronDown>
                    {/*Show*/}
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-4 h-4 hover:bg-transparent"></ChevronUp>
                    {/*Hide*/}
                  </>
                )}{" "}
                {/* 👈 button text changes based on state */}
              </Button>
            </TableHead>
            <TableHead
              align="left"
              className="featureName"
              style={{
                textAlign: "left",
                marginLeft: "0px",
                paddingLeft: "0px",
              }}
            >
              Business Info
            </TableHead>
            <TableHead
              align="left"
              className="featureErrors"
              style={{ textAlign: "left", color: "white" }}
            >
              {sortedFeatures.BusinessInfo.errors}&nbsp;Errors&nbsp;&nbsp;&nbsp;
              {sortedFeatures.BusinessInfo.warnings}&nbsp;Warnings
            </TableHead>
            <TableHead
              className="featureScans"
              style={{ textAlign: "left", color: "white" }}
            >
              {sortedFeatures.BusinessInfo.scans || 0}{" "}
              {sortedFeatures.BusinessInfo.scans === 1 ? "Scan" : "Scans"}
            </TableHead>
            <TableHead className="featureLastScaned" style={{ textAlign: "left", color: "white" }}>
            {sortedFeatures.BusinessInfo.lastScaned &&
              new Date(
                sortedFeatures.BusinessInfo.lastScaned
              ).getMilliseconds() > 0 ? (
                <> Last Scanned {" "} {new Date(
                    sortedFeatures.BusinessInfo.lastScaned
                  ).toLocaleString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: false,
                  })}
                </>
              ) : (
                <div style={{width:"200px", textAlign:"center"}}> - </div>
              )}
            </TableHead>
            <TableHead className="featureStatus">
              {sortedFeatures.BusinessInfo.status === "running" ||
                sortedFeatures.BusinessInfo.status === "queued" ? (
                  <div className="flex items-center text-primary justify-center">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    &nbsp; {sortedFeatures.BusinessInfo.status}...
                  </div>
                ) : sortedFeatures.BusinessInfo.scans && sortedFeatures.BusinessInfo.scans > 0 ? (
                  <div className="flex items-center gap-2 justify-center text-green-600 dark:text-green-400">
                    <CheckCircle2 className="h-5 w-5" /> &nbsp; Finished
                  </div>
                ) : (
                  <div style={{width:"100px"}}></div>
                )}
            </TableHead>
            <TableHead className="featureRescan">
              {sortedFeatures.BusinessInfo.status === "running" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="hover:!bg-transparent"
                  onClick={async (e) => {
                    e.stopPropagation();
                    try {
                      const res = await fetch(
                        `${BACKEND_URL}/stop-scan/${scan.id}`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            user_id: empersonatedUserId,
                            broken_links: false,
                            product_description: false,
                            business_information: true,
                            broken_links_feature_id:
                              sortedFeatures.BrokenLinks.id,
                            product_description_feature_id:
                              sortedFeatures.ProductsDescription.id,
                            business_information_feature_id: sortedFeatures.BusinessInfo.id,
                          }),
                        }
                      );
                      if (res.ok) {
                        toast.success("Scan stopping...");
                      }
                    } catch {
                      toast.error("Failed to stop scan");
                    }
                  }}
                >
                  <StopCircle className="text-destructive !h-6 !w-6" />
                </Button>
              ) : sortedFeatures.BusinessInfo.status === "queued" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="hover:!bg-transparent"
                  onClick={async (e) => {
                    e.stopPropagation();
                    try {
                      const res = await fetch(
                        `${BACKEND_URL}/cancel-scan/${scan.id}`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            user_id: empersonatedUserId,
                            broken_links: false,
                            product_description: false,
                            business_information: true,
                            broken_links_feature_id:
                              sortedFeatures.BrokenLinks.id,
                            product_description_feature_id:
                              sortedFeatures.ProductsDescription.id,
                            business_information_feature_id: sortedFeatures.BusinessInfo.id,
                          }),
                        }
                      );
                      if (res.ok) {
                        toast.success("Scan cancelled.");
                      }
                    } catch {
                      toast.error("Failed to cancel scan");
                    }
                  }}
                >
                  <XCircle className="text-destructive !h-6 !w-6" />
                </Button>
              ) : (
                <Button
                  id={`${scanId}-businessRescanButton`}
                  variant={"secondary"}
                  className="hover:!bg-transparent"
                  onClick={async (e) => {
                    e.stopPropagation();
                    e.preventDefault();

                    toast.message("Starting Business Info Scan...");

                    const button = document.getElementById(`${scanId}-businessRescanButton`) as HTMLElement;
                    button.style.display = "None";

                    try {
                      const res = await fetch(`${BACKEND_URL}/start-scan`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          url: scan.storeUrl,
                          user_id: empersonatedUserId,
                          broken_links: false,
                          product_description: false,
                          business_information: true,
                        }),
                      });
                      if (res.ok) {
                        toast.success("Rescan Started");
                      }
                    } catch {
                      toast.error("Failed To Send Rescan Request");
                    }

                    button.style.display = "inline";
                  }}
                >
                  <IconRefresh id={`${scanId}-businessInfoRescanIcon`} className="text-primary !h-6 !w-6" />
                </Button>
              )}
            </TableHead>
            <TableHead className="featureDownload">
              <Download
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownloadCSV_BusinessInfo();
                }}
              ></Download>
            </TableHead>
          </TableRow>

          {isCollapsedBusinessInfo || isLoadingBusinessInfo ? (
          <></>
        ) : (
            <TableRow>
              <TableCell>Filters</TableCell>
              <TableCell align="left" colSpan={7}>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showInsertedBusinessInfo}
                    onChange={(e) => {
                      setShowInsertedBusinessInfo(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Inserted
                </label>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showExtractedBusinessInfo}
                    onChange={(e) => {
                      setShowExtractedBusinessInfo(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Extracted
                </label>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showValueMismatchBusinessErrors}
                    onChange={(e) => {
                      setShowValueMismatchBusinessErrors(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Value-Mismatch
                </label>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showKeyMismatchBusinessErrors}
                    onChange={(e) => {
                      setShowKeyMismatchBusinessErrors(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Key-Mismatch
                </label>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showLinkMismatchBusinessErrors}
                    onChange={(e) => {
                      setShowLinkMismatchBusinessErrors(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Link-Mismatch
                </label>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showLinkTextMismatchBusinessErrors}
                    onChange={(e) => {
                      setShowLinkTextMismatchBusinessErrors(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Link-Text-Mismatch
                </label>
                <label
                  style={{
                    display: "inline-block",
                    marginLeft: "20px",
                    marginRight: "20px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showMissingBusinessInfo}
                    onChange={(e) => {
                      setShowMissingBusinessInfo(e.target.checked);
                    }}
                  ></input>
                  &nbsp;Missing
                </label>
              </TableCell>
            </TableRow>
        )}

          {sortedFeatures.BusinessInfo.status === "running" && (
            <TableRow>
              <TableCell colSpan={12}>
                <div className="mb-2 space-y-2 px-4">
                  <p
                    className="text-sm font-medium text-muted-foreground"
                    style={{ textAlign: "center" }}
                  >
                    Scanning in progress...
                  </p>
                  <Progress
                    value={
                      sortedFeatures.BusinessInfo.pagesFound &&
                      sortedFeatures.BusinessInfo.pagesFound > 0 &&
                      sortedFeatures.BusinessInfo.totalCrawled != null
                        ? Math.min(
                            (sortedFeatures.BusinessInfo.totalCrawled /
                              sortedFeatures.BusinessInfo.pagesFound) *
                              100,
                            100
                          )
                        : undefined
                    }
                    className="h-2 bg-white/10 [&>div]:bg-primary"
                  />
                  <div className="text-xs text-muted-foreground text-right">
                    {sortedFeatures.BusinessInfo.pagesFound &&
                    sortedFeatures.BusinessInfo.pagesFound > 0 &&
                    sortedFeatures.BusinessInfo.totalCrawled != null
                      ? `${sortedFeatures.BusinessInfo.totalCrawled} / ${
                          sortedFeatures.BusinessInfo.pagesFound
                        } pages (${Math.min(
                          Math.round(
                            (sortedFeatures.BusinessInfo.totalCrawled /
                              sortedFeatures.BusinessInfo.pagesFound) *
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

          {isCollapsedBusinessInfo ? (
            <></>
          ) : isLoadingBusinessInfo ? (
            <TableRow>
              <TableCell colSpan={8}>
            <Table>
              <TableHeader>
                <TableRow key={"Loading"}>
                  <TableCell
                    colSpan={7}
                    className="text-center py-10"
                    style={{ textAlign: "center" }}
                  >
                    <span
                      className="text-muted-foreground"
                      style={{
                        textAlign: "center",
                        display: "flex",
                        justifyContent: "center",
                      }}
                    >
                      <Loader2 className="h-5 w-5 animate-spin" />
                      &nbsp;&nbsp;Loading scan data...
                    </span>
                  </TableCell>
                </TableRow>
              </TableHeader>
            </Table>
            </TableCell>
            </TableRow>
          ) : visibleBusinessInfos.length === 0 ? (
            
            <TableRow>
              <TableCell colSpan={8}>
            <Table>
              <TableHeader>
                <TableRow key={"Empty"}>
                  <TableCell
                    colSpan={7}
                    className="text-center py-10"
                    style={{ textAlign: "center" }}
                  >
                    <span
                      className="text-muted-foreground"
                      style={{ textAlign: "center" }}
                    >
                      No Errors Detected !!
                    </span>
                  </TableCell>
                </TableRow>
              </TableHeader>
            </Table>
            </TableCell>
            </TableRow>
          ) : (
            <TableRow>
              <TableCell colSpan={8}>
            <div>
              <Table style={{ backgroundColor: "#404040", marginBottom: "30px" }}>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[10px]" />
                    <TableHead className="min-w-[100px]">Type</TableHead>
                    <TableHead className="min-w-[100px]">Action</TableHead>
                    <TableHead className="max-w-[500px]">Info</TableHead>
                    <TableHead className="min-w-[100px]">Sources</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {isCollapsedBusinessInfo ? (
                    <></>
                  ) : isLoadingBusinessInfo ? (
                    <TableRow key={"Loading"}>
                      <TableCell colSpan={7} className="text-center py-10">
                        <span className="text-muted-foreground">
                          <Loader2 className="h-5 w-5 animate-spin" />
                          Loading scan data...
                        </span>
                      </TableCell>
                    </TableRow>
                  ) : visibleBusinessInfos.length === 0 ? (
                    <TableRow key={"NoLinks"}>
                      <TableCell colSpan={7} className="text-center py-10">
                        <span className="text-muted-foreground italic">
                          No broken or external links found in this scan.
                        </span>
                      </TableCell>
                    </TableRow>
                  ) : (
                    visibleBusinessInfos.map((info, i) => (
                      <TableRow key={`${info.type}-${info.id}-${i + page}`}>
                        <TableCell>{(page - 1) * limit + (i + 1)}</TableCell>
                        <TableCell className="capitalize">{info.type}</TableCell>
                        <TableCell style={{ textAlign: "center" }}>
                          <Badge
                            variant={
                              info.action === "fix" ? "destructive" : info.action === "warning" ? "warning" : "secondary"
                            }
                          >
                            {info.action === "fix" ? "Fix" : info.action === "warning" ? "Warning" : "N/A"}
                          </Badge>
                        </TableCell>
                        <TableCell
                          className="gap-2 flex text-center text-sm justify-start"
                          style={{ overflow: "hidden", textAlign: "left" }}
                        >
                          <span>{info.info.split("\n").map((text, index) => (
                                    <span key={index}>
                                      {text}
                                      <br/>
                                    </span>
                                  ))}</span>
                        </TableCell>


                        <TableCell>
                          {info.sources.length > 0 ? (
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button size="sm" variant="outline">
                                  View Pages ({info.sources.length})
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-h-[80vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>Sources Of</DialogTitle>
                                  <p className="text-sm font-mono text-muted-foreground break-all">
                                  {info.info.split("\n").map((text, index) => (
                                    <span key={index}>
                                      {text}
                                      <br/>
                                    </span>
                                  ))}
                                  </p>
                                </DialogHeader>
                                <ul className="mt-2 list-none pl-1 space-y-2 text-sm">
                                  {info.sources.map((sources, idx) => (
                                    <li
                                      key={idx + (businessInfoPage - 1) * limit}
                                      className="flex items-center gap-3 justify-between"
                                    >
                                      <div className="flex items-center gap-2 flex-1 min-w-0">
                                        <Button
                                          size="icon"
                                          variant="ghost"
                                          className="h-fit w-fit shrink-0 mr-3"
                                          onClick={() =>
                                            copyToClipboard(
                                              sources.split(' ')[sources.split(' ').length -1]
                                            )
                                          }
                                        >
                                          <Copy className="!h-4 !w-4" />
                                        </Button>
                                        <span>
                                          {idx + 1} -{" "}
                                          {sources}
                                          <a href={sources.split(' ')[sources.split(' ').length -1]} target="_blank"><Eye className="ml-2 !h-4 !w-4 text-muted-foreground inline-flex" /></a>
                                        </span>
                                      </div>
                                    </li>
                                  ))}
                                </ul>
                              </DialogContent>
                            </Dialog>
                          ) : (
                            <span className="text-muted-foreground italic">
                              1 page
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              {!isLoadingBusinessInfo && filteredBusinessInfo.length > limit && (
                <div className="flex gap-2 mt-4 justify-center items-center">
                  {businessInfoPagination.map((p, idx) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="text-muted-foreground"
                      >
                        ...
                      </span>
                    ) : (
                      <Button
                        key={`page-${p}`}
                        size="sm"
                        variant={p === page ? "default" : "outline"}
                        onClick={() => handleBusinessInfoPageChange(p as number)}
                      >
                        {p}
                      </Button>
                    )
                  )}
                </div>
              )}
            </div>
            
            </TableCell>
            </TableRow>
          )}














        </TableHeader>
      </Table>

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
