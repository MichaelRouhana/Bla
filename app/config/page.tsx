"use client";

import React, { useEffect, useState } from "react";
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
// import { DescriptionWord, IgnoredBrokenLink, IgnoredExternalLink} from "@prisma/client";
import { IgnoredBrokenLink, IgnoredExternalLink} from "@prisma/client";
import { ChevronDown, ChevronUp } from "lucide-react";

// type FetchedWord = {
//   word: string;
//   language: string;
// }

const Page = () => {
  // State for external links
  const [externalLink, setExternalLink] = useState("");
  const [externalLinks, setExternalLinks] = useState<string[]>([]);
  // State for broken links
  const [brokenLink, setBrokenLink] = useState("");
  const [brokenLinks, setBrokenLinks] = useState<string[]>([]);

  // const [descriptionWords, setDescriptionWords] = useState<FetchedWord[]>([]);
  // const [englishWords, setEnglishWords] = useState<string[]>([]);
  // const [frenchWords, setFrenchWords] = useState<string[]>([]);
  // const [germanWords, setGermanWords] = useState<string[]>([]);
  // const [dutchWords, setDutchWords] = useState<string[]>([]);
  // const [italianWords, setItalianWords] = useState<string[]>([]);
  // const [spanishWords, setSpanishWords] = useState<string[]>([]);
  // const [danishWords, setDanishWords] = useState<string[]>([]);
  // const [czechWords, setCzechWords] = useState<string[]>([]);

  const [collapsedLinksTable, setCollapsedLinksTable] = useState(true)
  const [collapsedDescriptionTable, setCollapsedDescriptonTable] = useState(true)

  useEffect(() => {
    const fetchLinks = async () => {
      try {
        const [externalRes, brokenRes, descriptionRes] = await Promise.all([
          axios.get("/api/ignore-link/external"),
          axios.get("/api/ignore-link/broken"),
          axios.get("/api/description-word"),
        ]);

        if(descriptionRes && descriptionRes.data){
          // setEnglishWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "en").map((word: DescriptionWord) => word.word))
          // setEnglishWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "fr").map((word: DescriptionWord) => word.word))
          // setEnglishWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "de").map((word: DescriptionWord) => word.word))
          // setEnglishWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "nl").map((word: DescriptionWord) => word.word))
          // setEnglishWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "it").map((word: DescriptionWord) => word.word))
          // setEnglishWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "es").map((word: DescriptionWord) => word.word))
          // setEnglishWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "da").map((word: DescriptionWord) => word.word))
          // setEnglishWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "cs").map((word: DescriptionWord) => word.word))
          // setDescriptionWords(descriptionRes.data.map((wordd : DescriptionWord) => ({word:wordd.word, language:wordd.language})))
        }

        setExternalLinks(
          externalRes.data.map((l: IgnoredExternalLink) => l.url)
        );
        setBrokenLinks(brokenRes.data.map((l: IgnoredBrokenLink) => l.url));
      } catch {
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
    } catch {
      toast.error("Failed to add broken link");
    }
  };

  const handleRemoveExternalLink = async (link: string) => {
    try {
      await axios.delete("/api/ignore-link/external", { data: { url: link } });
      setExternalLinks((prev) => prev.filter((l) => l !== link));
      toast.success("External link removed");
    } catch {
      toast.error("Failed to remove external link");
    }
  };

  const handleRemoveBrokenLink = async (link: string) => {
    try {
      await axios.delete("/api/ignore-link/broken", { data: { url: link } });
      setBrokenLinks((prev) => prev.filter((l) => l !== link));
      toast.success("Broken link removed");
    } catch {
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
    } catch {
      toast.error("Failed to add external link");
    }
  };

  // function concatinateRows(){
  //   let index = -1;
  //   let rows : any = [];
  //   for(let i = 0; ; i++){
  //     if(englishWords.length > i || frenchWords.length > i || germanWords.length > i || dutchWords.length > i || italianWords.length > i || spanishWords.length > i || danishWords.length > i || czechWords.length > i){
  //       index++;
  //       rows[index] = [];

  //       englishWords.length > i ? rows[index].push(englishWords[i]) : rows[index].push(null);
  //       frenchWords.length > i ? rows[index].push(frenchWords[i]) : rows[index].push(null);
  //       englishWords.length > i ? rows[index].push(englishWords[i]) : rows[index].push(null);
  //       englishWords.length > i ? rows[index].push(englishWords[i]) : rows[index].push(null);
  //       englishWords.length > i ? rows[index].push(englishWords[i]) : rows[index].push(null);
  //       englishWords.length > i ? rows[index].push(englishWords[i]) : rows[index].push(null);
  //       englishWords.length > i ? rows[index].push(englishWords[i]) : rows[index].push(null);
  //       englishWords.length > i ? rows[index].push(englishWords[i]) : rows[index].push(null);

  //       if(englishWords.length > i){
  //         rows[index].push(englishWords[i])
  //       }
  //     }
      
  //   }
  // }

  return (
    <div className="p-4 w-full">
      <h1 className="text-3xl font-bold mb-6 text-center" 
        style={{cursor:"pointer", backgroundColor:"rgba(0, 255, 0, 0.4)", padding:"20px", borderRadius:"10px", marginBottom:"40px"}}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if(collapsedLinksTable === true){
            setCollapsedLinksTable(false)

            if(collapsedDescriptionTable === false){
              setCollapsedDescriptonTable(true);
            }
          }
          else{
            setCollapsedLinksTable(true)
          }
        }}
      >
        <div style={{display:"inline-block"}}>
          <div style={{display:"inline-block", transform:"translateY(10px)", marginRight:"10px"}}>
            {collapsedLinksTable ? ( 
              <ChevronDown style={{width:"35px", height:"35px"}}/>
            ) : (
              <ChevronUp style={{width:"35px", height:"35px"}}/>
            )}
          </div>
          <div style={{display:"inline-block"}}>
            Ignore Links
          </div>
        </div>
      </h1>
      {collapsedLinksTable ? (
        <></>
      ) : (
        <>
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
      </>)}


      <h1 className="text-3xl font-bold mb-6 text-center" 
        style={{cursor:"pointer", backgroundColor:"rgba(0, 255, 0, 0.4)", padding:"20px", borderRadius:"10px", marginBottom:"40px", marginTop:"40px"}}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if(collapsedDescriptionTable === true){
            setCollapsedDescriptonTable(false)

            if(collapsedLinksTable === false){
              setCollapsedLinksTable(true);
            }
          }
          else{
            setCollapsedDescriptonTable(true)
          }
        }}
      >
        <div style={{display:"inline-block"}}>
          <div style={{display:"inline-block", transform:"translateY(10px)", marginRight:"10px"}}>
            {collapsedDescriptionTable ? ( 
              <ChevronDown style={{width:"35px", height:"35px"}}/>
            ) : (
              <ChevronUp style={{width:"35px", height:"35px"}}/>
            )}
          </div>
          <div style={{display:"inline-block"}}>
            Products Description
          </div>
        </div>
      </h1>

      {collapsedDescriptionTable ? (
        <></>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>English</TableHead>
              <TableHead>French</TableHead>
              <TableHead>German</TableHead>
              <TableHead>Dutch</TableHead>
              <TableHead>Italian</TableHead>
              <TableHead>Spanish</TableHead>
              <TableHead>Danish</TableHead>
              <TableHead>Czech</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {/* {descriptionWords.map()} */}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default Page;
