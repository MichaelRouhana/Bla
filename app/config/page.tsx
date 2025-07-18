"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "@/components/ui/sonner";
import {
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Collapse,
  IconButton,
} from "@mui/material";
import { ExpandMore, ExpandLess } from "@mui/icons-material";
import { DescriptionWord, IgnoredBrokenLink, IgnoredExternalLink} from "@prisma/client";
import { useSession } from "next-auth/react";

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
  const [newWordInput, setNewWordInput] = useState("");

  const [collapsedLinksTable, setCollapsedLinksTable] = useState(true)
  const [collapsedDescriptionTable, setCollapsedDescriptonTable] = useState(true)

  const userPermissions = session?.user.permissions;

  const languages = ["en", "fr", "de", "nl", "it", "es", "da", "cs"]
  const languageLabels = {
    en: "English",
    fr: "French", 
    de: "German",
    nl: "Dutch",
    it: "Italian",
    es: "Spanish",
    da: "Danish",
    cs: "Czech"
  };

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
      setNewWordInput("");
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

  const toggleLinksTable = () => {
    setCollapsedLinksTable(!collapsedLinksTable);
    if (!collapsedLinksTable && !collapsedDescriptionTable) {
      setCollapsedDescriptonTable(true);
    }
  };

  const toggleDescriptionTable = () => {
    setCollapsedDescriptonTable(!collapsedDescriptionTable);
    if (!collapsedDescriptionTable && !collapsedLinksTable) {
      setCollapsedLinksTable(true);
    }
  };

  return (
    <Box sx={{ p: 4, width: '100%' }}>
      {(userPermissions?.includes("config:link_add") || userPermissions?.includes("config:link_delete")) && (
        <Box sx={{ mb: 5 }}>
          <Paper 
            elevation={2}
            sx={{ 
              p: 2.5, 
              borderRadius: 2, 
              backgroundColor: 'rgba(0, 255, 0, 0.1)',
              border: '1px solid rgba(0, 255, 0, 0.3)',
              cursor: 'pointer',
              mb: 5
            }}
            onClick={toggleLinksTable}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconButton sx={{ mr: 1 }}>
                {collapsedLinksTable ? <ExpandMore /> : <ExpandLess />}
              </IconButton>
              <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
                Ignore Links
              </Typography>
            </Box>
          </Paper>

          <Collapse in={!collapsedLinksTable}>
            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
              {/* External Links Section */}
              <Box sx={{ flex: 1 }}>
                <Paper elevation={1} sx={{ p: 3, height: '100%' }}>
                  <Typography variant="h5" sx={{ mb: 3, fontWeight: 'medium' }}>
                    External Links to Ignore
                  </Typography>
                  
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                      Add External Link
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <TextField
                        fullWidth
                        placeholder="https://example.com"
                        value={externalLink}
                        onChange={(e) => setExternalLink(e.target.value)}
                        size="small"
                      />
                      <Button 
                        variant="contained" 
                        onClick={handleAddExternalLink}
                        sx={{ whiteSpace: 'nowrap' }}
                      >
                        Add
                      </Button>
                    </Box>
                  </Box>

                  <Paper variant="outlined">
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>External Link</TableCell>
                          <TableCell sx={{ width: 100 }}>Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {externalLinks.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={2} sx={{ textAlign: 'center' }}>
                              No external links added.
                            </TableCell>
                          </TableRow>
                        ) : (
                          externalLinks.map((link, index) => (
                            <TableRow key={index}>
                              <TableCell sx={{ wordBreak: 'break-all' }}>
                                {link}
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="contained"
                                  color="error"
                                  size="small"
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
                  </Paper>
                </Paper>
              </Box>

              {/* Broken Links Section */}
              <Box sx={{ flex: 1 }}>
                <Paper elevation={1} sx={{ p: 3, height: '100%' }}>
                  <Typography variant="h5" sx={{ mb: 3, fontWeight: 'medium' }}>
                    Broken Links to Ignore
                  </Typography>
                  
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                      Add Broken Link
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <TextField
                        fullWidth
                        placeholder="https://example.com/broken"
                        value={brokenLink}
                        onChange={(e) => setBrokenLink(e.target.value)}
                        size="small"
                      />
                      <Button 
                        variant="contained" 
                        onClick={handleAddBrokenLink}
                        sx={{ whiteSpace: 'nowrap' }}
                      >
                        Add
                      </Button>
                    </Box>
                  </Box>

                  <Paper variant="outlined">
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Broken Link</TableCell>
                          <TableCell sx={{ width: 100 }}>Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {brokenLinks.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={2} sx={{ textAlign: 'center' }}>
                              No broken links added.
                            </TableCell>
                          </TableRow>
                        ) : (
                          brokenLinks.map((link, index) => (
                            <TableRow key={index}>
                              <TableCell sx={{ wordBreak: 'break-all' }}>
                                {link}
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="contained"
                                  color="error"
                                  size="small"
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
                  </Paper>
                </Paper>
              </Box>
            </Box>
          </Collapse>
        </Box>
      )}
      
      {(userPermissions?.includes("config:description_add") || userPermissions?.includes("config:description_delete")) && (
        <Box>
          <Paper 
            elevation={2}
            sx={{ 
              p: 2.5, 
              borderRadius: 2, 
              backgroundColor: 'rgba(0, 255, 0, 0.1)',
              border: '1px solid rgba(0, 255, 0, 0.3)',
              cursor: 'pointer',
              mb: 5
            }}
            onClick={toggleDescriptionTable}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconButton sx={{ mr: 1 }}>
                {collapsedDescriptionTable ? <ExpandMore /> : <ExpandLess />}
              </IconButton>
              <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
                Products Description
              </Typography>
            </Box>
          </Paper>

          <Collapse in={!collapsedDescriptionTable}>
            <Paper elevation={1} sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Add New Word or Expression
              </Typography>
              
              <Box sx={{ display: 'flex', gap: 2, mb: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                <TextField
                  label="Expression"
                  placeholder="Elevate your style"
                  value={newWordInput}
                  onChange={(e) => setNewWordInput(e.target.value)}
                  sx={{ minWidth: 200 }}
                />
                
                <FormControl sx={{ minWidth: 120 }}>
                  <InputLabel>Language</InputLabel>
                  <Select
                    value={selectedLanguage}
                    onChange={(e) => setSelectedLanguage(e.target.value)}
                    label="Language"
                  >
                    {languages.map((lang) => (
                      <MenuItem key={lang} value={lang}>
                        {languageLabels[lang as keyof typeof languageLabels]}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                
                <Button 
                  variant="contained" 
                  color="success"
                  onClick={() => handleCreateNewWord(newWordInput, selectedLanguage)}
                  disabled={!newWordInput.trim()}
                >
                  Add
                </Button>
              </Box>

              <Paper variant="outlined">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell colSpan={2} sx={{ textAlign: 'center', fontWeight: 'bold' }}>
                        English
                      </TableCell>
                      <TableCell colSpan={2} sx={{ textAlign: 'center', fontWeight: 'bold' }}>
                        French
                      </TableCell>
                      <TableCell colSpan={2} sx={{ textAlign: 'center', fontWeight: 'bold' }}>
                        German
                      </TableCell>
                      <TableCell colSpan={2} sx={{ textAlign: 'center', fontWeight: 'bold' }}>
                        Dutch
                      </TableCell>
                      <TableCell colSpan={2} sx={{ textAlign: 'center', fontWeight: 'bold' }}>
                        Italian
                      </TableCell>
                      <TableCell colSpan={2} sx={{ textAlign: 'center', fontWeight: 'bold' }}>
                        Spanish
                      </TableCell>
                      <TableCell colSpan={2} sx={{ textAlign: 'center', fontWeight: 'bold' }}>
                        Danish
                      </TableCell>
                      <TableCell colSpan={2} sx={{ textAlign: 'center', fontWeight: 'bold' }}>
                        Czech
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {concatinateRows().map((row, index) => (
                      <TableRow key={index}>
                        {row.map((word, inx) => (
                          <React.Fragment key={`${index}-${inx}`}>
                            <TableCell sx={{ borderRight: 'none' }}>
                              <Typography variant="body2" sx={{ p: 0.5 }}>
                                {word}
                              </Typography>
                            </TableCell>
                            <TableCell sx={{ width: 80 }}>
                              {word && (
                                <Button
                                  variant="contained"
                                  color="error"
                                  size="small"
                                  onClick={() => handleDeleteWord(word, languages[inx])}
                                  sx={{ minWidth: 'auto', px: 1 }}
                                >
                                  Delete
                                </Button>
                              )}
                            </TableCell>
                          </React.Fragment>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Paper>
            </Paper>
          </Collapse>
        </Box>
      )}
    </Box>
  );
};

export default Page;
