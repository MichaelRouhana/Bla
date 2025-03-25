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

interface BrokenLinkWithOccurrences extends BrokenLink {
  occurrences: BrokenLinkOccurrence[];
}

export default function Page() {
  const [storeUrl, setStoreUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const { data: session } = useSession();
  const [scans, setScans] = useState<Scan[]>([]);
  const [expandedScanId, setExpandedScanId] = useState<string | null>(null);
  const [logCache, setLogCache] = useState<
    Record<string, BrokenLinkWithOccurrences[]>
  >({});

  const handleStartScan = async () => {
    if (!storeUrl) return;

    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("http://127.0.0.1:8000/start-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_url: storeUrl,
          user_id: session?.user.id, // Replace with real user ID
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage("✅ Scan started!");
        setStoreUrl("");
      } else {
        setMessage(`❌ Error: ${data.message || "Failed to start scan"}`);
      }
    } catch {
      setMessage("❌ Failed to reach backend.");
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

  return (
    <div>
      <PushSetup />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Store URL</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Started</TableHead>
            <TableHead>Completed</TableHead>
            <TableHead>Links</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {scans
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
                  <TableCell>{scan.storeUrl}</TableCell>
                  <TableCell>{scan.status}</TableCell>
                  <TableCell>
                    {new Date(scan.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    {scan.completedAt
                      ? new Date(scan.completedAt).toLocaleString()
                      : "⏳ In Progress"}
                  </TableCell>
                  <TableCell>{scan.totalChecked || "-"}</TableCell>
                </TableRow>
                {expandedScanId === scan.id && (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <ScanLogViewer
                        scanId={scan.id}
                        cachedBrokenLinks={logCache[scan.id]}
                        onCacheUpdate={(data) =>
                          setLogCache((prev) => ({ ...prev, [scan.id]: data }))
                        }
                      />
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            ))}
        </TableBody>
      </Table>
      <div className="p-4 space-y-6 max-w-xl mx-auto">
        <div className="space-y-2">
          <Label htmlFor="storeUrl">Enter Shopify Store URL</Label>
          <Input
            id="storeUrl"
            placeholder="https://example.myshopify.com"
            value={storeUrl}
            onChange={(e) => setStoreUrl(e.target.value)}
          />
          <Button onClick={handleStartScan} disabled={loading}>
            {loading ? "Starting..." : "Start Scan"}
          </Button>
          {message && <p className="text-sm mt-2">{message}</p>}
        </div>
      </div>
    </div>
  );
}
