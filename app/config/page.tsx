"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import axios from "axios";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const Page = () => {
  // Get user session (adjust if needed)
  const { data: session } = useSession();

  // State for external links
  const [externalLink, setExternalLink] = useState("");
  const [externalLinks, setExternalLinks] = useState<string[]>([]);
  // State for broken links
  const [brokenLink, setBrokenLink] = useState("");
  const [brokenLinks, setBrokenLinks] = useState<string[]>([]);

  useEffect(() => {
    const fetchLinks = async () => {
      try {
        const [externalRes, brokenRes] = await Promise.all([
          axios.get("/api/ignore-link/external"),
          axios.get("/api/ignore-link/broken"),
        ]);

        setExternalLinks(externalRes.data.map((l: any) => l.url));
        setBrokenLinks(brokenRes.data.map((l: any) => l.url));
      } catch (err) {
        toast.error("Failed to fetch ignore links");
      }
    };

    fetchLinks();
  }, []);

  const handleAddBrokenLink = async () => {
    const trimmed = brokenLink.trim();
    if (!trimmed) return;

    try {
      await axios.post("/api/ignore-link/broken", { url: trimmed });
      setBrokenLinks((prev) => [...prev, trimmed]);
      setBrokenLink("");
      toast.success("Broken link added");
    } catch (err) {
      console.error(err);
      toast.error("Failed to add broken link");
    }
  };

  const handleRemoveExternalLink = async (link: string) => {
    try {
      await axios.delete("/api/ignore-link/external", { data: { url: link } });
      setExternalLinks((prev) => prev.filter((l) => l !== link));
      toast.success("External link removed");
    } catch (err) {
      console.error(err);
      toast.error("Failed to remove external link");
    }
  };

  const handleRemoveBrokenLink = async (link: string) => {
    try {
      await axios.delete("/api/ignore-link/broken", { data: { url: link } });
      setBrokenLinks((prev) => prev.filter((l) => l !== link));
      toast.success("Broken link removed");
    } catch (err) {
      console.error(err);
      toast.error("Failed to remove broken link");
    }
  };

  const handleAddExternalLink = async () => {
    const trimmed = externalLink.trim();
    if (!trimmed) return;

    try {
      await axios.post("/api/ignore-link/external", { url: trimmed });
      setExternalLinks((prev) => [...prev, trimmed]);
      setExternalLink("");
      toast.success("External link added");
    } catch (err) {
      console.error(err);
      toast.error("Failed to add external link");
    }
  };

  return (
    <div className="p-4 w-full">
      <h1 className="text-3xl font-bold mb-6 text-center">Ignore Links</h1>
      {/* Full-width container for the two tables */}
      <div className="w-full flex justify-between">
        {/* Left: External Links Table */}
        <div className="w-1/2 pr-2">
          <h2 className="text-xl font-semibold mb-4">
            External Links to Ignore
          </h2>
          <div className="mb-4">
            <Label
              htmlFor="external-link"
              className="block text-sm font-medium text-gray-700"
            >
              Add External Link
            </Label>
            <div className="mt-2 flex gap-2">
              <Input
                id="external-link"
                placeholder="https://example.com"
                value={externalLink}
                onChange={(e) => setExternalLink(e.target.value)}
                className="w-full"
              />
              <Button onClick={handleAddExternalLink}>Add</Button>
            </div>
          </div>
          <Table className="w-full">
            <TableHeader>
              <TableRow>
                <TableHead>External Link</TableHead>
                <TableHead className="w-24">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {externalLinks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={2} className="text-center">
                    No external links added.
                  </TableCell>
                </TableRow>
              ) : (
                externalLinks.map((link, index) => (
                  <TableRow key={index}>
                    <TableCell className="break-words">{link}</TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleRemoveExternalLink(link)}
                      >
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Right: Broken Links Table */}
        <div className="w-1/2 pl-2 text-right">
          <h2 className="text-xl font-semibold mb-4">Broken Links to Ignore</h2>
          <div className="mb-4">
            <Label
              htmlFor="broken-link"
              className="block text-sm font-medium text-gray-700"
            >
              Add Broken Link
            </Label>
            <div className="mt-2 flex gap-2">
              <Input
                id="broken-link"
                placeholder="https://example.com/broken"
                value={brokenLink}
                onChange={(e) => setBrokenLink(e.target.value)}
                className="w-full"
              />
              <Button onClick={handleAddBrokenLink}>Add</Button>
            </div>
          </div>
          <Table className="w-full">
            <TableHeader>
              <TableRow>
                <TableHead>Broken Link</TableHead>
                <TableHead className="w-24">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {brokenLinks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={2} className="text-center">
                    No broken links added.
                  </TableCell>
                </TableRow>
              ) : (
                brokenLinks.map((link, index) => (
                  <TableRow key={index}>
                    <TableCell className="break-words">{link}</TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleRemoveBrokenLink(link)}
                      >
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
};

export default Page;
