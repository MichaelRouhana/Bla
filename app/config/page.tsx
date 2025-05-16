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
import { DescriptionWord, IgnoredBrokenLink, IgnoredExternalLink} from "@prisma/client";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useSession } from "next-auth/react";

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

  const [englishWords, setEnglishWords] = useState<string[]>([]);
  const [frenchWords, setFrenchWords] = useState<string[]>([]);
  const [germanWords, setGermanWords] = useState<string[]>([]);
  const [dutchWords, setDutchWords] = useState<string[]>([]);
  const [italianWords, setItalianWords] = useState<string[]>([]);
  const [spanishWords, setSpanishWords] = useState<string[]>([]);
  const [danishWords, setDanishWords] = useState<string[]>([]);
  const [czechWords, setCzechWords] = useState<string[]>([]);

  const {data: session} = useSession();

  const [selectedLanguage, setSelectedLanguage] = useState("en");

  const [collapsedLinksTable, setCollapsedLinksTable] = useState(true)
  const [collapsedDescriptionTable, setCollapsedDescriptonTable] = useState(true)

  const userPermissions = session?.user.permissions;

  const languages = ["en", "fr", "de", "nl", "it", "es", "da", "cs"]

  useEffect(() => {
    const fetchLinks = async () => {
      try {
        const [externalRes, brokenRes, descriptionRes] = await Promise.all([
          axios.get("/api/ignore-link/external"),
          axios.get("/api/ignore-link/broken"),
          axios.get("/api/description"),
        ]);

        if(descriptionRes && descriptionRes.data){
          setEnglishWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "en").map((word: DescriptionWord) => word.word))
          setFrenchWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "fr").map((word: DescriptionWord) => word.word))
          setGermanWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "de").map((word: DescriptionWord) => word.word))
          setDutchWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "nl").map((word: DescriptionWord) => word.word))
          setItalianWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "it").map((word: DescriptionWord) => word.word))
          setSpanishWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "es").map((word: DescriptionWord) => word.word))
          setDanishWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "da").map((word: DescriptionWord) => word.word))
          setCzechWords(descriptionRes.data.filter((word: DescriptionWord) => word.language === "cs").map((word: DescriptionWord) => word.word))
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

  

  function concatinateRows() : (string | null)[][]{
    let index = -1;
    const rows : (string | null)[][] = [];
    for(let i = 0; ; i++){
      if(englishWords.length > i || frenchWords.length > i || germanWords.length > i || dutchWords.length > i || italianWords.length > i || spanishWords.length > i || danishWords.length > i || czechWords.length > i){
        index++;
        rows[index] = [];

        if(englishWords.length > i) {rows[index].push(englishWords[i])} else{rows[index].push("");}
        if(frenchWords.length > i) {rows[index].push(frenchWords[i])} else{rows[index].push("");}
        if(germanWords.length > i) {rows[index].push(germanWords[i])} else{rows[index].push("");}
        if(dutchWords.length > i) {rows[index].push(dutchWords[i])} else{rows[index].push("");}
        if(italianWords.length > i) {rows[index].push(italianWords[i])} else{rows[index].push("");}
        if(spanishWords.length > i) {rows[index].push(spanishWords[i])} else{rows[index].push("");}
        if(danishWords.length > i) {rows[index].push(danishWords[i])} else{rows[index].push("");}
        if(czechWords.length > i) {rows[index].push(czechWords[i])} else{rows[index].push("");}
      }
      else{
        break;
      }
      
    }
    return rows;
  }

  async function handleCreateNewWord(expression : string, lang : string){
    try{
      toast.message("Adding New Word....");
      await axios.post(`/api/description`, {word: expression, language: lang});
      setNewLanguages(expression, lang, "insert");
      toast.success("Word Added Successfully");
    }
    catch{
      toast.error("Failed To Add Word");
    }
  }

  async function handleDeleteWord(word : string, language: string){
    try{
      toast.message("Deleting Word....");
      await axios.delete(`/api/description`, { data: { word: word, language: language } })
      setNewLanguages(word, language, "delete");
      toast.success("Word Deleted Successfully")
    }
    catch{
      toast.error("Failed To Delete Word")
    }
  }

  function setNewLanguages(word : string, language : string, operation : string){
    if(operation === "insert"){
      if(language === "en"){ setEnglishWords((prev) => [...prev, word]) }
      if(language === "fr"){ setFrenchWords((prev) => [...prev, word]) }
      if(language === "de"){ setGermanWords((prev) => [...prev, word]) }
      if(language === "nl"){ setDutchWords((prev) => [...prev, word]) }
      if(language === "it"){ setItalianWords((prev) => [...prev, word]) }
      if(language === "es"){ setSpanishWords((prev) => [...prev, word]) }
      if(language === "da"){ setDanishWords((prev) => [...prev, word]) }
      if(language === "cs"){ setCzechWords((prev) => [...prev, word]) }
    }
    else{ // operation === "delete"
      if(language === "en"){ setEnglishWords((prev) => prev.filter((wordd) => wordd != word)) }
      if(language === "fr"){ setFrenchWords((prev) => prev.filter((wordd) => wordd != word)) }
      if(language === "de"){ setGermanWords((prev) => prev.filter((wordd) => wordd != word)) }
      if(language === "nl"){ setDutchWords((prev) => prev.filter((wordd) => wordd != word)) }
      if(language === "it"){ setItalianWords((prev) => prev.filter((wordd) => wordd != word)) }
      if(language === "es"){ setSpanishWords((prev) => prev.filter((wordd) => wordd != word)) }
      if(language === "da"){ setDanishWords((prev) => prev.filter((wordd) => wordd != word)) }
      if(language === "cs"){ setCzechWords((prev) => prev.filter((wordd) => wordd != word)) }
    }
  }

  return (
    <div className="p-4 w-full">

      {(userPermissions?.includes("config:link_add") || userPermissions?.includes("config:link_delete")) && (
        <>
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
      </>)}
      
      {(userPermissions?.includes("config:description_add") || userPermissions?.includes("config:description_delete")) && (
        <>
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

        <>
          <div style={{margin:"10px"}}>Add New Word or Expression</div>
          <div style={{margin:"10px 10px 30px 10px"}}>
            <label>Expression:&nbsp;&nbsp;<input id="NewWordInputField" type="text" placeholder="Elevate your style" style={{padding:"3px 7px 3px 7px"}}></input>&nbsp;&nbsp;</label> {/*value={newWord} onChange={(e) => setNewWord(e.target.value)}*/}
            <label>Language:
              <select onChange={(e) => setSelectedLanguage(e.target.value)} style={{backgroundColor:"black"}}>
                <option value={"en"}>English</option>
                <option value={"fr"}>French</option>
                <option value={"de"}>German</option>
                <option value={"nl"}>Dutch</option>
                <option value={"it"}>Italian</option>
                <option value={"es"}>Spanish</option>
                <option value={"da"}>Danish</option>
                <option value={"cs"}>Czech</option>
              </select>
            </label>
            <button 
              style={{margin:"3px 25px 3px 25px", backgroundColor:"rgba(0, 255, 0, 0.4)", padding:"3px 7px 3px 7px", borderRadius:"5px"}}
              onClick={() => {
                const inputElement = document.getElementById("NewWordInputField") as HTMLInputElement;
                const inputValue = inputElement.value;
                handleCreateNewWord(inputValue, selectedLanguage);
            }}>Add</button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead colSpan={2}>English</TableHead>
                <TableHead colSpan={2}>French</TableHead>
                <TableHead colSpan={2}>German</TableHead>
                <TableHead colSpan={2}>Dutch</TableHead>
                <TableHead colSpan={2}>Italian</TableHead>
                <TableHead colSpan={2}>Spanish</TableHead>
                <TableHead colSpan={2}>Danish</TableHead>
                <TableHead colSpan={2}>Czech</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {concatinateRows().map((row, index) => {
                return <TableRow key={index}>
                  {row.map((word, inx) => {
                    return <React.Fragment key={index + "-" + inx}>
                    <TableCell key={inx} style={{borderRight:"None", textAlign:"left"}}>
                      <span style={{display:"inline-block", margin:"3px"}}>{word}</span>
                    </TableCell>
                    <TableCell key={"Action-"+inx}>
                    {word != "" && (
                        <button 
                        className="bg-destructive"
                        style={{display:"inline-block", width:"fill", marginRight:"5px", marginLeft:"5px", padding:"5px",  borderRadius:"10px"}}
                        onClick={() => {
                          const expression = word === null ? "" : word;
                          handleDeleteWord(expression, languages[inx])}}
                        >Delete</button>
                      )}
                    </TableCell>
                    </React.Fragment>
                  })}
                </TableRow>
              })}
            </TableBody>
          </Table>
        </>
      )}
      </>)}
    </div>
  );
};

export default Page;
