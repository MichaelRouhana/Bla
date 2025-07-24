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
  Chip,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import {
  IconUsers,
  IconScan,
  IconBugOff,
  IconCoins,
  IconClock,
  IconTrendingUp,
} from "@tabler/icons-react";

const darkTheme = createTheme({
  palette: {
    mode: "dark",
    background: { default: "#0c0a09", paper: "#0c0a09" },
    text: { primary: "#f2f2f2" },
    primary: { main: "#b2ff94" },
    divider: "rgba(255,255,255,0.12)",
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: "#171717",
          borderRadius: 12,
          border: "1px solid #292524",
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            backgroundColor: "#171717",
            borderRadius: 8,
            "& fieldset": {
              borderColor: "#292524",
            },
            "&:hover fieldset": {
              borderColor: "#b2ff94",
            },
            "&.Mui-focused fieldset": {
              borderColor: "#b2ff94",
            },
          },
          "& .MuiInputLabel-root": {
            color: "#a1a1aa",
          },
          "& .MuiInputBase-input": {
            color: "#f2f2f2",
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

export default function AnalyticsPage() {
  const { data: session } = useSession();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Date range state
  const [startDate, setStartDate] = useState<Date | null>(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
  );
  const [endDate, setEndDate] = useState<Date | null>(new Date());
  
  // Admin filters
  const [userFilter, setUserFilter] = useState("");
  const [urlFilter, setUrlFilter] = useState("");
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string }>>([]);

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

  useEffect(() => {
    fetchDashboardData();
  }, [session?.user?.id, fetchDashboardData]);

  const handleApplyFilters = () => {
    fetchDashboardData();
  };

  if (loading) {
    return (
      <ThemeProvider theme={darkTheme}>
        <CssBaseline />
        <Box px={2} py={1} display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress sx={{ color: "#b2ff94" }} />
        </Box>
      </ThemeProvider>
    );
  }

  if (error) {
    return (
      <ThemeProvider theme={darkTheme}>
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
              bgcolor: "#b2ff94",
              color: "#0c0a09",
            }}
          >
            <IconScan size={24} />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ color: "#f2f2f2" }}>
              {data.totalScansPerformed}
            </Typography>
            <Typography variant="body2" sx={{ color: "#a1a1aa" }}>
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
            <Typography variant="h5" sx={{ color: "#f2f2f2" }}>
              {data.remainingTokens}
            </Typography>
            <Typography variant="body2" sx={{ color: "#a1a1aa" }}>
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
            <Typography variant="h5" sx={{ color: "#f2f2f2" }}>
              {data.estimatedScansLeft}
            </Typography>
            <Typography variant="body2" sx={{ color: "#a1a1aa" }}>
              Estimated Scans Left
            </Typography>
          </Box>
        </CardContent>
      </Card>

      <Card sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}>
        <CardContent>
          <Typography variant="h6" sx={{ color: "#f2f2f2", mb: 2 }}>
            Scan Cost Analysis
          </Typography>
          <Box sx={{ textAlign: "center", py: 2 }}>
            <Typography variant="h4" sx={{ color: "#b2ff94" }}>
              {data.averageCreditsPerScan}
            </Typography>
            <Typography variant="body2" sx={{ color: "#a1a1aa" }}>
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
            md: 'repeat(4, 1fr)',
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
              <Typography variant="h5" sx={{ color: "#f2f2f2" }}>
                {data.totalUsers}
              </Typography>
              <Typography variant="body2" sx={{ color: "#a1a1aa" }}>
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
                bgcolor: "#b2ff94",
                color: "#0c0a09",
              }}
            >
              <IconScan size={24} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ color: "#f2f2f2" }}>
                {data.totalScans}
              </Typography>
              <Typography variant="body2" sx={{ color: "#a1a1aa" }}>
                Total Scans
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
                bgcolor: "#10b981",
                color: "#ffffff",
              }}
            >
              <IconClock size={24} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ color: "#f2f2f2" }}>
                {data.scansThisWeek}
              </Typography>
              <Typography variant="body2" sx={{ color: "#a1a1aa" }}>
                Scans This Week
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
                bgcolor: "#ef4444",
                color: "#ffffff",
              }}
            >
              <IconBugOff size={24} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ color: "#f2f2f2" }}>
                {data.linkErrorRate}%
              </Typography>
              <Typography variant="body2" sx={{ color: "#a1a1aa" }}>
                Link Error Rate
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
            md: 'repeat(3, 1fr)',
          },
          gap: 3,
          mb: 3,
        }}
      >
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ color: "#f2f2f2", mb: 2 }}>
              Performance Metrics
            </Typography>
            <Box sx={{ textAlign: "center", py: 1 }}>
              <Typography variant="h4" sx={{ color: "#b2ff94" }}>
                {data.averageScansPerUser}
              </Typography>
              <Typography variant="body2" sx={{ color: "#a1a1aa" }}>
                Avg Scans Per User
              </Typography>
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ color: "#f2f2f2", mb: 2 }}>
              Credits Usage
            </Typography>
            <Box sx={{ textAlign: "center", py: 1 }}>
              <Typography variant="h4" sx={{ color: "#f59e0b" }}>
                {data.totalCreditsUsed}
              </Typography>
              <Typography variant="body2" sx={{ color: "#a1a1aa" }}>
                Total Credits Used
              </Typography>
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ color: "#f2f2f2", mb: 2 }}>
              Feature Usage
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              {data.featureBreakdown.map((feature) => (
                <Box
                  key={feature.featureName}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography variant="body2" sx={{ color: "#f2f2f2" }}>
                    {feature.featureName}
                  </Typography>
                  <Chip
                    label={feature.count}
                    size="small"
                    sx={{ bgcolor: "#292524", color: "#f2f2f2" }}
                  />
                </Box>
              ))}
            </Box>
          </CardContent>
        </Card>
      </Box>

      {/* Enhanced Top Users Table with Credits */}
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ color: "#f2f2f2", mb: 2 }}>
            Top Users by Scan Volume
          </Typography>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: "#a1a1aa" }}>Rank</TableCell>
                  <TableCell sx={{ color: "#a1a1aa" }}>User</TableCell>
                  <TableCell sx={{ color: "#a1a1aa" }}>Email</TableCell>
                  <TableCell sx={{ color: "#a1a1aa" }} align="right">
                    Scans
                  </TableCell>
                  <TableCell sx={{ color: "#a1a1aa" }} align="right">
                    Credits Remaining
                  </TableCell>
                  <TableCell sx={{ color: "#a1a1aa" }} align="right">
                    Credits Spent
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.topUsers.map((userStat, index) => (
                  <TableRow key={userStat.user.id}>
                    <TableCell sx={{ color: "#f2f2f2" }}>
                      #{index + 1}
                    </TableCell>
                    <TableCell sx={{ color: "#f2f2f2" }}>
                      {userStat.user.name || "Unknown"}
                    </TableCell>
                    <TableCell sx={{ color: "#a1a1aa" }}>
                      {userStat.user.email}
                    </TableCell>
                    <TableCell sx={{ color: "#b2ff94" }} align="right">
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
              <Typography variant="body2" sx={{ color: "#a1a1aa" }}>
                No users with scans found in the selected date range
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>
    </>
  );

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <Box px={2} py={1}>
          <Typography variant="h4" sx={{ color: "#f2f2f2", mb: 3 }}>
            {isAdmin ? "Admin Dashboard" : "My Dashboard"}
          </Typography>

          {/* Date Range Picker and Filters */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" sx={{ color: "#f2f2f2", mb: 2 }}>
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
                      <InputLabel sx={{ color: "#a1a1aa" }}>User Filter</InputLabel>
                      <Select
                        value={userFilter}
                        onChange={(e) => setUserFilter(e.target.value)}
                        label="User Filter"
                        sx={{ color: "#f2f2f2" }}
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
                    bgcolor: "#b2ff94",
                    color: "#0c0a09",
                    "&:hover": { bgcolor: "#9fed7e" },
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
