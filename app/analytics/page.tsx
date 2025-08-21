"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import axios from "axios";
import {
  createTheme,
  ThemeProvider,
  CssBaseline,
  Box,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import {
  IconUsers,
  IconScan,
  IconCoins,
  IconTrendingUp,
} from "@tabler/icons-react";

// Theme-aware component
function AnalyticsContent() {
  const { data: session } = useSession();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);
  
  // Date range state
  const [startDate, setStartDate] = useState<Date | null>(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
  );
  const [endDate, setEndDate] = useState<Date | null>(new Date());
  
  // Admin filters
  const [userFilter, setUserFilter] = useState("");
  const [urlFilter, setUrlFilter] = useState("");
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string }>>([]);

  // Check current theme
  useEffect(() => {
    const checkTheme = () => {
      const isDark = document.documentElement.classList.contains('dark');
      setIsDarkMode(isDark);
    };
    
    checkTheme();
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    
    return () => observer.disconnect();
  }, []);

  // Create dynamic theme based on current mode
  const theme = createTheme({
    palette: {
      mode: isDarkMode ? "dark" : "light",
      background: { 
        default: isDarkMode ? "#0c0a09" : "#ffffff", 
        paper: isDarkMode ? "#1c1917" : "#f8fafc" 
      },
      text: { 
        primary: isDarkMode ? "#f2f2f2" : "#0f172a" 
      },
      primary: { 
        main: isDarkMode ? "#b2ff94" : "#10b981" 
      },
      divider: isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)",
    },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundColor: isDarkMode ? "#1c1917" : "#f8fafc",
            borderRadius: 12,
            border: `1px solid ${isDarkMode ? "#292524" : "#e2e8f0"}`,
          },
        },
      },
      MuiTextField: {
        styleOverrides: {
          root: {
            "& .MuiOutlinedInput-root": {
              backgroundColor: isDarkMode ? "#171717" : "#ffffff",
              borderRadius: 8,
              "& fieldset": {
                borderColor: isDarkMode ? "#292524" : "#cbd5e1",
              },
              "&:hover fieldset": {
                borderColor: isDarkMode ? "#b2ff94" : "#10b981",
              },
              "&.Mui-focused fieldset": {
                borderColor: isDarkMode ? "#b2ff94" : "#10b981",
              },
            },
            "& .MuiInputLabel-root": {
              color: isDarkMode ? "#f2f2f2" : "#475569",
            },
            "& .MuiInputBase-input": {
              color: isDarkMode ? "#f2f2f2" : "#0f172a",
            },
          },
        },
      },
    },
  });

  interface DashboardData {
    role: "admin" | "user";
    data: AdminData | UserData;
  }

  interface AdminData {
    totalUsers: number;
    totalScans: number;
    scansThisWeek: number;
    averageScansPerUser: number;
    topUsers: Array<{
      user: { id: string; name: string | null; email: string };
      scanCount: number;
      creditsRemaining: number;
      creditsSpent: number;
    }>;
    linkErrorRate: number;
    totalCreditsUsed: number;
    featureBreakdown: Array<{
      featureName: string;
      count: number;
    }>;
  }

  interface UserData {
    totalScansPerformed: number;
    remainingTokens: number;
    estimatedScansLeft: number;
    averageCreditsPerScan: number;
  }

  const isAdmin = dashboardData?.role === "admin";

  

  // Fetch available users for admin filter
  useEffect(() => {
    if (isAdmin) {
      axios
        .get("/api/users")
        .then((res) => setUsers(res.data))
        .catch(console.error);
    }
  }, [isAdmin]);

  // Fetch dashboard data
  const fetchDashboardData = useCallback(async () => {
    if (!session?.user?.id) return;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (startDate) params.append("from", startDate.toISOString());
      if (endDate) params.append("to", endDate.toISOString());
      if (userFilter) params.append("userId", userFilter);
      if (urlFilter && urlFilter.trim()) params.append("storeUrl", urlFilter.trim());

      const response = await axios.get(`/api/dashboard?${params.toString()}`);
      setDashboardData(response.data);
    } catch (err: unknown) {
      console.error("Dashboard fetch error:", err);
      let errorMessage = "Failed to fetch dashboard data";
      
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { error?: string }; status?: number } };
        if (axiosError.response?.status === 403) {
          errorMessage = axiosError.response.data?.error || "Access denied - insufficient permissions";
        } else if (axiosError.response?.status === 401) {
          errorMessage = "Session expired - please log in again";
        } else if (axiosError.response?.data?.error) {
          errorMessage = axiosError.response.data.error;
        }
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [session?.user?.id, startDate, endDate, userFilter, urlFilter]);

  // Initial data fetch (without filters)
  const fetchInitialData = useCallback(async () => {
    if (!session?.user?.id) return;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (startDate) params.append("from", startDate.toISOString());
      if (endDate) params.append("to", endDate.toISOString());

      const response = await axios.get(`/api/dashboard?${params.toString()}`);
      setDashboardData(response.data);
    } catch (err: unknown) {
      console.error("Dashboard fetch error:", err);
      let errorMessage = "Failed to fetch dashboard data";
      
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { error?: string }; status?: number } };
        if (axiosError.response?.status === 403) {
          errorMessage = axiosError.response.data?.error || "Access denied - insufficient permissions";
        } else if (axiosError.response?.status === 401) {
          errorMessage = "Session expired - please log in again";
        } else if (axiosError.response?.data?.error) {
          errorMessage = axiosError.response.data.error;
        }
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [session?.user?.id, startDate, endDate]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const handleApplyFilters = () => {
    fetchDashboardData();
  };

  if (loading) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box px={2} py={1} display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress sx={{ color: "var(--primary)" }} />
        </Box>
      </ThemeProvider>
    );
  }

  if (error) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box px={2} py={1}>
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        </Box>
      </ThemeProvider>
    );
  }

  const renderUserDashboard = (data: UserData) => (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          sm: 'repeat(2, 1fr)',
          md: 'repeat(3, 1fr)',
        },
        gap: 3,
        mb: 3,
      }}
    >
      <Card>
        <CardContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Box
            sx={{
              p: 1,
              borderRadius: 2,
              bgcolor: isDarkMode ? "#b2ff94" : "#10b981",
              color: "#0c0a09",
            }}
          >
            <IconScan size={24} />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ color: "var(--foreground)" }}>
              {data.totalScansPerformed}
            </Typography>
            <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
              Total Scans Performed
            </Typography>
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Box
            sx={{
              p: 1,
              borderRadius: 2,
              bgcolor: "#3b82f6",
              color: "#ffffff",
            }}
          >
            <IconCoins size={24} />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ color: "var(--foreground)" }}>
              {data.remainingTokens}
            </Typography>
            <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
              Remaining Tokens
            </Typography>
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Box
            sx={{
              p: 1,
              borderRadius: 2,
              bgcolor: "#f59e0b",
              color: "#ffffff",
            }}
          >
            <IconTrendingUp size={24} />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ color: "var(--foreground)" }}>
              {data.estimatedScansLeft}
            </Typography>
            <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
              Estimated Scans Left
            </Typography>
          </Box>
        </CardContent>
      </Card>

      <Card sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}>
        <CardContent>
          <Typography variant="h6" sx={{ color: "var(--foreground)", mb: 2 }}>
            Scan Cost Analysis
          </Typography>
          <Box sx={{ textAlign: "center", py: 2 }}>
            <Typography variant="h4" sx={{ color: "var(--primary)" }}>
              {data.averageCreditsPerScan}
            </Typography>
            <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
              Average Credits Per Scan
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );

  const renderAdminDashboard = (data: AdminData) => (
    <>
      {/* KPI Cards */}
              <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(2, 1fr)',
            },
            gap: 3,
            mb: 3,
          }}
        >
        <Card>
          <CardContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Box
              sx={{
                p: 1,
                borderRadius: 2,
                bgcolor: "#3b82f6",
                color: "#ffffff",
              }}
            >
              <IconUsers size={24} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ color: "var(--foreground)" }}>
                {data.totalUsers}
              </Typography>
              <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
                Total Users
              </Typography>
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Box
              sx={{
                p: 1,
                borderRadius: 2,
                bgcolor: isDarkMode ? "#b2ff94" : "#10b981",
                color: "#0c0a09",
              }}
            >
              <IconScan size={24} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ color: "var(--foreground)" }}>
                {data.totalScans}
              </Typography>
              <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
                Total Scans
              </Typography>
            </Box>
          </CardContent>
        </Card>


      </Box>

      {/* Secondary Metrics */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(2, 1fr)',
          },
          gap: 3,
          mb: 3,
        }}
      >
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ color: "var(--foreground)", mb: 2 }}>
              Performance Metrics
            </Typography>
            <Box sx={{ textAlign: "center", py: 1 }}>
              <Typography variant="h4" sx={{ color: "var(--primary)" }}>
                {data.averageScansPerUser}
              </Typography>
              <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
                Avg Scans Per User
              </Typography>
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ color: "var(--foreground)", mb: 2 }}>
              Credits Usage
            </Typography>
            <Box sx={{ textAlign: "center", py: 1 }}>
              <Typography variant="h4" sx={{ color: "#f59e0b" }}>
                {data.totalCreditsUsed}
              </Typography>
              <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
                Total Credits Used
              </Typography>
            </Box>
          </CardContent>
        </Card>


      </Box>

      {/* Enhanced Top Users Table with Credits */}
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ color: "var(--foreground)", mb: 2 }}>
            Top Users by Scan Volume
          </Typography>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: "var(--muted-foreground)" }}>Rank</TableCell>
                  <TableCell sx={{ color: "var(--muted-foreground)" }}>User</TableCell>
                  <TableCell sx={{ color: "var(--muted-foreground)" }}>Email</TableCell>
                  <TableCell sx={{ color: "var(--muted-foreground)" }} align="right">
                    Scans
                  </TableCell>
                  <TableCell sx={{ color: "var(--muted-foreground)" }} align="right">
                    Credits Remaining
                  </TableCell>
                  <TableCell sx={{ color: "var(--muted-foreground)" }} align="right">
                    Credits Spent
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.topUsers.map((userStat, index) => (
                  <TableRow key={userStat.user.id}>
                    <TableCell sx={{ color: "var(--foreground)" }}>
                      #{index + 1}
                    </TableCell>
                    <TableCell sx={{ color: "var(--foreground)" }}>
                      {userStat.user.name || "Unknown"}
                    </TableCell>
                    <TableCell sx={{ color: "var(--muted-foreground)" }}>
                      {userStat.user.email}
                    </TableCell>
                    <TableCell sx={{ color: "var(--primary)" }} align="right">
                      {userStat.scanCount}
                    </TableCell>
                    <TableCell sx={{ color: "#3b82f6" }} align="right">
                      {userStat.creditsRemaining.toLocaleString()}
                    </TableCell>
                    <TableCell sx={{ color: "#f59e0b" }} align="right">
                      {userStat.creditsSpent.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {data.topUsers.length === 0 && (
            <Box sx={{ textAlign: "center", py: 3 }}>
              <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
                No users with scans found in the selected date range
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>
    </>
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <Box px={2} py={1}>
          <Typography variant="h4" sx={{ color: "var(--foreground)", mb: 3 }}>
            {isAdmin ? "Admin Dashboard" : "My Dashboard"}
          </Typography>

          {/* Date Range Picker and Filters */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" sx={{ color: "var(--foreground)", mb: 2 }}>
                Filters
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: 'repeat(2, 1fr)',
                    md: isAdmin ? 'repeat(3, 1fr) repeat(2, 0.8fr) 0.8fr' : 'repeat(2, 1fr) 0.8fr',
                  },
                  gap: 2,
                  alignItems: 'center',
                }}
              >
                <DatePicker
                  label="Start Date"
                  value={startDate}
                  onChange={setStartDate}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      size: "small",
                    },
                  }}
                />
                <DatePicker
                  label="End Date"
                  value={endDate}
                  onChange={setEndDate}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      size: "small",
                    },
                  }}
                />
                
                {isAdmin && (
                  <>
                    <FormControl fullWidth size="small">
                      <InputLabel sx={{ color: "var(--foreground)" }}>User Filter</InputLabel>
                      <Select
                        value={userFilter}
                        onChange={(e) => setUserFilter(e.target.value)}
                        label="User Filter"
                        sx={{ color: "var(--foreground)" }}
                      >
                        <MenuItem value="">All Users</MenuItem>
                        {users.map((user) => (
                          <MenuItem key={user.id} value={user.id}>
                            {user.name || user.email}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <TextField
                      label="URL Filter"
                      value={urlFilter}
                      onChange={(e) => setUrlFilter(e.target.value)}
                      placeholder="e.g., shopify.com, mystore.com"
                      fullWidth
                      size="small"
                      helperText="Filter scans by store URL/domain"
                    />
                  </>
                )}
                
                <Button
                  variant="contained"
                  onClick={handleApplyFilters}
                  sx={{
                    bgcolor: "var(--primary)",
                    color: "var(--primary-foreground)",
                    "&:hover": { bgcolor: "var(--primary)", opacity: 0.8 },
                  }}
                  fullWidth
                >
                  Apply Filters
                </Button>
              </Box>
            </CardContent>
          </Card>

          {/* Dashboard Content */}
          {dashboardData && (
            <>
              {isAdmin
                ? renderAdminDashboard(dashboardData.data as AdminData)
                : renderUserDashboard(dashboardData.data as UserData)}
            </>
          )}
        </Box>
      </LocalizationProvider>
    </ThemeProvider>
  );
}

export default function AnalyticsPage() {
  return <AnalyticsContent />;
}
