"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "@/components/ui/sonner";
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Button,
  TextField,
  Collapse,
  IconButton,
  FormControlLabel,
  Checkbox,
  Tabs,
  Tab,
} from "@mui/material";
import { ExpandMore, ExpandLess } from "@mui/icons-material";
import { IgnoredBrokenLink, IgnoredExternalLink} from "@prisma/client";
import { useSession } from "next-auth/react";
import ConfigurationForm from "./components/ConfigurationForm";
import ConfigurationTable, { type ExpressionRow } from "./components/ConfigurationTable";

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`config-tabpanel-${index}`}
      aria-labelledby={`config-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ py: 3, px: 2 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

function a11yProps(index: number) {
  return {
    id: `config-tab-${index}`,
    'aria-controls': `config-tabpanel-${index}`,
  };
}

const Page = () => {
  // State for external links
  const [externalLink, setExternalLink] = useState("");
  const [externalLinks, setExternalLinks] = useState<string[]>([]);
  // State for broken links
  const [brokenLink, setBrokenLink] = useState("");
  const [brokenLinks, setBrokenLinks] = useState<string[]>([]);

  // Canonical expression rows (key with language values)
  const [expressionRows, setExpressionRows] = useState<ExpressionRow[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [exprLoading, setExprLoading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [exprError, setExprError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [missingOnly, setMissingOnly] = useState(false);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>("asc");

  // Tab state
  const [tabValue, setTabValue] = useState(0);

  const {data: session} = useSession();

  const [collapsedLinksTable, setCollapsedLinksTable] = useState(true);

  const userPermissions = session?.user.permissions;

  // Fetch expressions from new API
  const fetchExpressions = async () => {
    try {
      setExprLoading(true);
      setExprError(null);
      const params = new URLSearchParams();
      if (searchTerm) params.set("search", searchTerm);
      const res = await axios.get<ExpressionRow[]>(`/api/description-expressions?${params.toString()}`);
      let data = res.data || [];
      if (missingOnly) {
        const langs = ["en","fr","de","nl","it","es","da","cs"] as const;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data = data.filter((row: any) => langs.some((l) => !row[l]));
      }
      const sorted = [...data].sort((a, b) => sortDirection === 'asc' ? a.key.localeCompare(b.key) : b.key.localeCompare(a.key));
      setExpressionRows(sorted);
    } catch (e) {
      console.error(e);
      setExprError("Failed to load expressions");
    } finally {
      setExprLoading(false);
    }
  };

  useEffect(() => {
    const fetchLinks = async () => {
      try {
        const [externalRes, brokenRes] = await Promise.all([
          axios.get("/api/ignore-link/external"),
          axios.get("/api/ignore-link/broken"),
        ]);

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

  useEffect(() => {
    fetchExpressions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, missingOnly, sortDirection]);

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

  const handleExpressionsChanged = () => {
    fetchExpressions();
  };

  const toggleLinksTable = () => {
    setCollapsedLinksTable(!collapsedLinksTable);
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  return (
    <Box sx={{ 
      p: 4, 
      width: '100%', 
      backgroundColor: "var(--background)",
      minHeight: "100vh"
    }}>
      {(userPermissions?.includes("config:link_add") || userPermissions?.includes("config:link_delete")) && (
        <Box sx={{ mb: 5 }}>
          <Paper 
            elevation={2}
            sx={{ 
              p: 2.5, 
              borderRadius: 2, 
              backgroundColor: 'var(--card)',
              border: '1px solid var(--border)',
              cursor: 'pointer',
              mb: 5,
              boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
            }}
            onClick={toggleLinksTable}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconButton sx={{ mr: 1 }}>
                {collapsedLinksTable ? <ExpandMore /> : <ExpandLess />}
              </IconButton>
              <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold', color: "var(--foreground)" }}>
                Ignore Links
              </Typography>
            </Box>
          </Paper>

          <Collapse in={!collapsedLinksTable}>
            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
              {/* External Links Section */}
              <Box sx={{ flex: 1 }}>
                <Paper elevation={1} sx={{ 
                  p: 3, 
                  height: '100%', 
                  backgroundColor: 'var(--card)',
                  border: '1px solid var(--border)',
                  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
                }}>
                  <Typography variant="h5" sx={{ mb: 3, fontWeight: 'medium', color: "var(--foreground)" }}>
                    External Links to Ignore
                  </Typography>
                  
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" sx={{ mb: 1, color: "var(--foreground)" }}>
                      Add External Link
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <TextField
                        fullWidth
                        placeholder="https://example.com"
                        value={externalLink}
                        onChange={(e) => setExternalLink(e.target.value)}
                        size="small"
                        sx={{
                          "& .MuiInputLabel-root": {
                            color: "var(--foreground)",
                          },
                          "& .MuiOutlinedInput-root": {
                            backgroundColor: "var(--input)",
                            "& fieldset": {
                              borderColor: "var(--border)",
                            },
                            "&:hover fieldset": {
                              borderColor: "var(--ring)",
                            },
                            "&.Mui-focused fieldset": {
                              borderColor: "var(--ring)",
                            },
                            "& input": {
                              color: "var(--foreground)",
                            },
                            "& input::placeholder": {
                              color: "var(--muted-foreground)",
                              opacity: 0.7,
                            },
                          },
                        }}
                      />
                      <Button 
                        variant="contained" 
                        onClick={handleAddExternalLink}
                        sx={{ 
                          whiteSpace: 'nowrap',
                          backgroundColor: "#10b981",
                          color: "#ffffff",
                          fontWeight: "600",
                          "&:hover": {
                            backgroundColor: "#059669",
                          },
                        }}
                      >
                        Add
                      </Button>
                    </Box>
                  </Box>

                  <Paper variant="outlined" sx={{ backgroundColor: "var(--card)" }}>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ backgroundColor: "var(--card)", color: "var(--foreground)" }}>External Link</TableCell>
                          <TableCell sx={{ width: 100, backgroundColor: "var(--card)", color: "var(--foreground)" }}>Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {externalLinks.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={2} sx={{ textAlign: 'center', backgroundColor: "var(--card)", color: "var(--foreground)" }}>
                              No external links added.
                            </TableCell>
                          </TableRow>
                        ) : (
                          externalLinks.map((link, index) => (
                            <TableRow key={index}>
                              <TableCell sx={{ wordBreak: 'break-all', backgroundColor: "var(--card)", color: "var(--foreground)" }}>
                                {link}
                              </TableCell>
                              <TableCell sx={{ backgroundColor: "var(--card)" }}>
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
                <Paper elevation={1} sx={{ 
                  p: 3, 
                  height: '100%', 
                  backgroundColor: 'var(--card)',
                  border: '1px solid var(--border)',
                  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
                }}>
                  <Typography variant="h5" sx={{ mb: 3, fontWeight: 'medium', color: "var(--foreground)" }}>
                    Broken Links to Ignore
                  </Typography>
                  
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" sx={{ mb: 1, color: "var(--foreground)" }}>
                      Add Broken Link
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <TextField
                        fullWidth
                        placeholder="https://example.com/broken"
                        value={brokenLink}
                        onChange={(e) => setBrokenLink(e.target.value)}
                        size="small"
                        sx={{
                          "& .MuiInputLabel-root": {
                            color: "var(--foreground)",
                          },
                          "& .MuiOutlinedInput-root": {
                            backgroundColor: "var(--input)",
                            "& fieldset": {
                              borderColor: "var(--border)",
                            },
                            "&:hover fieldset": {
                              borderColor: "var(--ring)",
                            },
                            "&.Mui-focused fieldset": {
                              borderColor: "var(--ring)",
                            },
                            "& input": {
                              color: "var(--foreground)",
                            },
                            "& input::placeholder": {
                              color: "var(--muted-foreground)",
                              opacity: 0.7,
                            },
                          },
                        }}
                      />
                      <Button 
                        variant="contained" 
                        onClick={handleAddBrokenLink}
                        sx={{ 
                          whiteSpace: 'nowrap',
                          backgroundColor: "#10b981",
                          color: "#ffffff",
                          fontWeight: "600",
                          "&:hover": {
                            backgroundColor: "#059669",
                          },
                        }}
                      >
                        Add
                      </Button>
                    </Box>
                  </Box>

                  <Paper variant="outlined" sx={{ backgroundColor: "var(--card)" }}>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ backgroundColor: "var(--card)", color: "var(--foreground)" }}>Broken Link</TableCell>
                          <TableCell sx={{ width: 100, backgroundColor: "var(--card)", color: "var(--foreground)" }}>Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {brokenLinks.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={2} sx={{ textAlign: 'center', backgroundColor: "var(--card)", color: "var(--foreground)" }}>
                              No broken links added.
                            </TableCell>
                          </TableRow>
                        ) : (
                          brokenLinks.map((link, index) => (
                            <TableRow key={index}>
                              <TableCell sx={{ wordBreak: 'break-all', backgroundColor: "var(--card)", color: "var(--foreground)" }}>
                                {link}
                              </TableCell>
                              <TableCell sx={{ backgroundColor: "var(--card)" }}>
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
          <Typography 
            variant="h4" 
            component="h1" 
            sx={{ 
              fontWeight: 'bold', 
              color: 'var(--foreground)',
              mb: 3,
              textAlign: 'center'
            }}
          >
            Products Description
          </Typography>

          <Paper elevation={1} sx={{ 
            borderRadius: 2, 
            backgroundColor: 'var(--card)',
            border: '1px solid var(--border)',
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
          }}>
            <Box sx={{ borderBottom: 1, borderColor: 'var(--border)' }}>
              <Tabs 
                value={tabValue} 
                onChange={handleTabChange} 
                aria-label="configuration tabs"
                sx={{
                  '& .MuiTab-root': {
                    color: 'var(--muted-foreground)',
                    fontWeight: 500,
                    '&.Mui-selected': {
                      color: 'var(--primary)',
                      fontWeight: 600,
                    },
                    '&:hover': {
                      color: 'var(--foreground)',
                    },
                  },
                  '& .MuiTabs-indicator': {
                    backgroundColor: 'var(--primary)',
                    height: 3,
                  },
                }}
              >
                <Tab label="Add New Word" {...a11yProps(0)} />
                <Tab label="View Expressions" {...a11yProps(1)} />
              </Tabs>
            </Box>

            <TabPanel value={tabValue} index={0}>
              <ConfigurationForm onSubmitted={handleExpressionsChanged} />
            </TabPanel>

            <TabPanel value={tabValue} index={1}>
              {/* Form controls */}
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
                <TextField
                  size="small"
                  placeholder="Search by key or value..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  sx={{ minWidth: 260 }}
                />
                <FormControlLabel
                  control={<Checkbox checked={missingOnly} onChange={(e) => setMissingOnly(e.target.checked)} />}
                  label="Show rows with missing languages"
                />
              </Box>

              <ConfigurationTable 
                rows={expressionRows}
                total={expressionRows.length}
                sortDirection={sortDirection}
                onToggleSort={() => setSortDirection((p) => (p === 'asc' ? 'desc' : 'asc'))}
                onChanged={handleExpressionsChanged}
              />
            </TabPanel>
          </Paper>
        </Box>
      )}
    </Box>
  );
};

export default Page;
