import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  BrokenLink,
  BrokenLinkOccurrence,
  ExternalLink,
  ExternalLinkOccurrence,
} from "@prisma/client";
import axios from "axios";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import socket from "@/lib/socket";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { BACKEND_URL } from "@/lib/config";
import { useSession } from "next-auth/react";

interface BrokenLinkWithOccurrences extends BrokenLink {
  occurrences: BrokenLinkOccurrence[];
}
interface ExternalLinkWithOccurrences extends ExternalLink {
  occurrences: ExternalLinkOccurrence[];
}

function getBadgeVariant(code: string) {
  switch (code) {
    case "404":
      return "destructive";
    case "401":
    case "403":
    case "429":
    case "500":
      return "warning";
    default:
      return "secondary";
  }
}

export default function ScanLogs({
  scanId,
  scanRunning,
}: {
  scanId: string;
  scanRunning: boolean;
}) {
  const [brokenLinks, setBrokenLinks] = useState<BrokenLinkWithOccurrences[]>(
    []
  );
  const [revalidating, setRevalidating] = useState(false);
  const [externalLinks, setExternalLinks] = useState<
    ExternalLinkWithOccurrences[]
  >([]);
  const [modalData, setModalData] = useState<{
    url: string;
    occurrences: { pageTitle: string; pageUrl: string }[];
  } | null>(null);

  const { data: session } = useSession();

  const revalidateAllBrokenLinks = async () => {
    setRevalidating(true);
    try {
      const payload = brokenLinks.map((link) => ({
        id: link.id,
        brokenUrl: link.brokenUrl,
        pageUrls: link.occurrences.map((o) => o.pageUrl).filter(Boolean),
      }));
      await axios.post(`${BACKEND_URL}/revalidate-fix/${scanId}`, {
        links: payload,
      });
      console.log("Revalidate sent:", payload);
    } catch (err) {
      console.error("Revalidate failed:", err);
    } finally {
      setRevalidating(false);
    }
  };

  useEffect(() => {
    axios.get(`/api/get-scan/${scanId}`).then((res) => {
      setBrokenLinks(res.data.brokenLinks || []);
      setExternalLinks(res.data.externalLinks || []);
    });
  }, [scanId]);

  useEffect(() => {
    if (!scanRunning || !session?.user) return;

    socket.emit("join", { room: `scan-${scanId}` });
    socket.emit("join", { room: `scan-${session.user.id}` });
    socket.emit("join", { userId: session.user.id });

    const handleNewBrokenLink = (newLink: BrokenLink) => {
      setBrokenLinks((prev) => {
        const exists = prev.find((l) => l.id === newLink.id);
        if (exists) return prev;
        return [...prev, { ...newLink, occurrences: [] }];
      });
    };

    const handleNewExternalLink = (newLink: ExternalLink) => {
      setExternalLinks((prev) => {
        const exists = prev.find((l) => l.id === newLink.id);
        if (exists) return prev;
        return [...prev, { ...newLink, occurrences: [] }];
      });
    };

    const handleExternalOccurrence = (occurrence: ExternalLinkOccurrence) => {
      setExternalLinks((prev) =>
        prev.map((link) =>
          link.id === occurrence.externalLinkId
            ? {
                ...link,
                occurrenceCount: link.occurrenceCount + 1,
                occurrences: [...(link.occurrences || []), occurrence], // <-- defensive
              }
            : link
        )
      );
    };

    const handleBrokenOccurrence = (occurrence: BrokenLinkOccurrence) => {
      setBrokenLinks((prev) =>
        prev.map((link) =>
          link.id === occurrence.brokenLinkId
            ? {
                ...link,
                occurrenceCount: link.occurrenceCount + 1,
                occurrences: [...(link.occurrences || []), occurrence], // <-- defensive
              }
            : link
        )
      );
    };

    const handleBrokenLinkDeleted = ({
      brokenLinkId,
    }: {
      brokenLinkId: string;
    }) => {
      console.log("🚮 Received brokenLinkDeleted:", brokenLinkId);
      setBrokenLinks((prev) =>
        prev.filter((l) => String(l.id) !== brokenLinkId)
      );
    };

    socket.on("brokenlink:new", handleNewBrokenLink);
    socket.on("externallink:new", handleNewExternalLink);
    socket.on("brokenlink:occurrence", handleBrokenOccurrence);
    socket.on("externallink:occurrence", handleExternalOccurrence);
    socket.on("brokenlink:deleted", handleBrokenLinkDeleted);

    return () => {
      socket.off("brokenlink:new", handleNewBrokenLink);
      socket.off("externallink:new", handleNewExternalLink);
      socket.off("brokenlink:occurrence", handleBrokenOccurrence);
      socket.off("externallink:occurrence", handleExternalOccurrence);
      socket.off("brokenlink:deleted", handleBrokenLinkDeleted);
      socket.emit("leave", { room: `scan-${scanId}` });
    };
  }, [scanId, scanRunning, session?.user]);

  return (
    <>
      <Accordion type="multiple" className="p-4 w-full">
        {/* Broken Links */}
        <AccordionItem value="broken-links">
          <AccordionTrigger className="text-lg font-semibold w-fit">
            Broken Links ({brokenLinks.length})
          </AccordionTrigger>
          <AccordionContent className="space-y-3 w-full">
            {brokenLinks.length > 0 && (
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-medium text-muted-foreground">
                  Found {brokenLinks.length} broken link
                  {brokenLinks.length !== 1 && "s"}
                </h3>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={revalidateAllBrokenLinks}
                  disabled={revalidating}
                >
                  {revalidating ? "Revalidating..." : "Revalidate Fix"}
                </Button>
              </div>
            )}
            {brokenLinks.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead />
                    <TableHead className="w-20">HTTP Code</TableHead>
                    <TableHead>Broken URL</TableHead>
                    <TableHead className="w-24">Occurrences</TableHead>
                    <TableHead className="w-28">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {brokenLinks.map((link, i) => (
                    <TableRow key={i}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>
                        <Badge variant={getBadgeVariant(link.errorCode)}>
                          {link.errorCode}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm font-mono break-words whitespace-normal w-full">
                          {link.brokenUrl}
                        </p>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-muted-foreground">
                          {link.occurrenceCount} pages
                        </span>
                      </TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setModalData({
                                  url: link.brokenUrl,
                                  occurrences: link.occurrences.map((o) => ({
                                    pageTitle: o.pageTitle,
                                    pageUrl: o.pageUrl,
                                  })),
                                })
                              }
                            >
                              View Pages
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-h-[80vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>Occurrences of</DialogTitle>
                              <p className="text-sm font-mono break-all text-muted-foreground">
                                {modalData?.url}
                              </p>
                            </DialogHeader>
                            <ul className="mt-2 list-disc pl-5 space-y-1 text-sm">
                              {modalData?.occurrences.map((occ, idx) => (
                                <li key={idx}>
                                  <Link
                                    href={occ.pageUrl || "#"}
                                    target="_blank"
                                    className="underline"
                                  >
                                    {occ.pageTitle || "Unknown Page"}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-muted-foreground italic">
                No broken links found.
              </p>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* External Links */}
        <AccordionItem value="external-links">
          <AccordionTrigger className="text-lg font-semibold">
            External Links ({externalLinks.length})
          </AccordionTrigger>
          <AccordionContent className="space-y-3 w-full">
            {externalLinks.length > 0 ? (
              externalLinks.map((link, i) => (
                <div
                  key={i}
                  className="flex flex-col md:flex-row justify-between border bg-muted/30 p-3 rounded-md gap-2 w-full"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-mono break-words whitespace-normal w-full text-primary">
                        {link.externalUrl}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        ({link.occurrenceCount} pages)
                      </span>
                    </div>
                  </div>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setModalData({
                            url: link.externalUrl,
                            occurrences: link.occurrences.map((o) => ({
                              pageTitle: o.pageTitle,
                              pageUrl: o.pageUrl,
                            })),
                          })
                        }
                      >
                        View Pages
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Occurrences of</DialogTitle>
                        <p className="text-sm font-mono break-all text-muted-foreground">
                          {modalData?.url}
                        </p>
                      </DialogHeader>
                      <ul className="mt-2 list-disc pl-5 space-y-1 text-sm">
                        {modalData?.occurrences.map((occ, idx) => (
                          <li key={idx}>
                            <Link
                              href={occ.pageUrl || "#"}
                              target="_blank"
                              className="underline"
                            >
                              {occ.pageTitle || "Unknown Page"}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </DialogContent>
                  </Dialog>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground italic">
                No external links found.
              </p>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </>
  );
}
