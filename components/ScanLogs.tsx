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

export default function ScanLogs({ scanId }: { scanId: string }) {
  const [brokenLinks, setBrokenLinks] = useState<BrokenLinkWithOccurrences[]>(
    []
  );
  const [externalLinks, setExternalLinks] = useState<
    ExternalLinkWithOccurrences[]
  >([]);
  const [modalData, setModalData] = useState<{
    url: string;
    occurrences: { pageTitle: string; pageUrl: string }[];
  } | null>(null);

  useEffect(() => {
    axios.get(`/api/get-scan/${scanId}`).then((res) => {
      setBrokenLinks(res.data.brokenLinks || []);
      setExternalLinks(res.data.externalLinks || []);
    });
  }, [scanId]);

  return (
    <>
      <Accordion type="multiple" className="p-4 w-full">
        {/* Broken Links */}
        <AccordionItem value="broken-links">
          <AccordionTrigger className="text-lg font-semibold w-fit">
            Broken Links ({brokenLinks.length})
          </AccordionTrigger>
          <AccordionContent className="space-y-3 w-full">
            {brokenLinks.length > 0 ? (
              brokenLinks.map((link, i) => (
                <div
                  key={i}
                  className="flex flex-col md:flex-row justify-start border bg-muted/30 p-3 rounded-md gap-2 w-full"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={getBadgeVariant(link.errorCode)}>
                        {link.errorCode}
                      </Badge>
                      <p className="text-sm font-mono break-words whitespace-normal w-full">
                        {link.brokenUrl}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        ({link.occurrences.length} pages)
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
                </div>
              ))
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
                        ({link.occurrences.length} pages)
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
