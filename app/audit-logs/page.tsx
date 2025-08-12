"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Card,
  CardContent,
  Divider,
  CircularProgress,
  Alert,
} from "@mui/material";

import {
  Search as SearchIcon,
  Visibility as ViewIcon,
  Close as CloseIcon,
} from "@mui/icons-material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import axios from "axios";

interface AuditLog {
  id: string;
  action: string;
  details: string;
  createdAt: string;
  userId: string;
  user: {
    name: string;
    email: string;
  };
}

interface AuditLogDetails {
  [key: string]: unknown;
}

const actionColors: { [key: string]: string } = {
  "Low credits notification sent": "warning",
  "Notification marked as read": "info",
  "Notification clicked": "primary",
  "Notification dismissed": "default",
  "Top-up completed": "success",
  "Credit threshold updated": "secondary",
  "Credits deducted": "error",
  "Credits added": "success",
};

export default function AuditLogsPage() {
  const { data: session } = useSession();
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRecipient, setSelectedRecipient] = useState("");
  const [selectedActor, setSelectedActor] = useState("");
  const [selectedAction, setSelectedAction] = useState("");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  
  // Users and actions for filters
  const [users, setUsers] = useState<{ id: string; name: string; email: string }[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  
  // Detail view
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  // Fetch audit logs
  const fetchAuditLogs = React.useCallback(async () => {
    try {
      setLoading(true);
             const params = new URLSearchParams({
         page: (page + 1).toString(),
         limit: rowsPerPage.toString(),
         ...(searchTerm && { search: searchTerm }),
         ...(selectedRecipient && { recipientId: selectedRecipient }),
         ...(selectedActor && { userId: selectedActor }),
         ...(selectedAction && { action: selectedAction }),
         ...(startDate && { startDate: startDate.toISOString() }),
         ...(endDate && { endDate: endDate.toISOString() }),
       });

      const response = await axios.get(`/api/audit-logs?${params}`);
      setAuditLogs(response.data.logs);
      setTotalCount(response.data.total);
    } catch (err) {
      setError("Failed to fetch audit logs");
      console.error("Error fetching audit logs:", err);
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, searchTerm, selectedRecipient, selectedActor, selectedAction, startDate, endDate]);

  // Fetch users and actions for filters
  const fetchFilterData = async () => {
    try {
      const [usersResponse, actionsResponse] = await Promise.all([
        axios.get("/api/users"),
        axios.get("/api/audit-logs/actions"),
      ]);
      setUsers(usersResponse.data);
      setActions(actionsResponse.data);
    } catch (err) {
      console.error("Error fetching filter data:", err);
    }
  };

  useEffect(() => {
    fetchFilterData();
  }, []);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  const handlePageChange = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleViewDetails = (log: AuditLog) => {
    setSelectedLog(log);
    setDetailDialogOpen(true);
  };

  const parseDetails = (details: string): AuditLogDetails => {
    try {
      return JSON.parse(details);
    } catch {
      return { raw: details };
    }
  };

  const getRecipientInfo = (details: string): { name: string; email: string } => {
    try {
      const parsed = JSON.parse(details);
      return {
        name: parsed.recipient_name || "Unknown",
        email: parsed.recipient_email || "Unknown"
      };
    } catch {
      return { name: "Unknown", email: "Unknown" };
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedRecipient("");
    setSelectedActor("");
    setSelectedAction("");
    setStartDate(null);
    setEndDate(null);
    setPage(0);
  };

  if (!session?.user?.permissions?.includes("user:delete")) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          You don&apos;t have permission to view audit logs.
        </Alert>
      </Box>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Audit Logs
        </Typography>
        
                 {/* Filters */}
         <Card sx={{ mb: 3 }}>
           <CardContent>
                           <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                                 {/* Search and Date Filters */}
                 <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center" }}>
                   <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
                     <TextField
                       fullWidth
                       label="Search"
                       value={searchTerm}
                       onChange={(e) => setSearchTerm(e.target.value)}
                       InputProps={{
                         startAdornment: <SearchIcon sx={{ mr: 1, color: "text.secondary" }} />,
                       }}
                       placeholder="Search by user, action, or details..."
                     />
                   </Box>
                   
                   <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
                     <DatePicker
                       label="Start Date"
                       value={startDate}
                       onChange={setStartDate}
                       slotProps={{ textField: { fullWidth: true } }}
                     />
                   </Box>
                   
                   <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
                     <DatePicker
                       label="End Date"
                       value={endDate}
                       onChange={setEndDate}
                       slotProps={{ textField: { fullWidth: true } }}
                     />
                   </Box>
                   
                   <Box sx={{ flex: "0 0 auto" }}>
                     <Button
                       variant="outlined"
                       onClick={clearFilters}
                       startIcon={<CloseIcon />}
                     >
                       Clear
                     </Button>
                   </Box>
                 </Box>
                 
                 {/* Action and User Filters */}
                 <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center" }}>
                   <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
                     <FormControl fullWidth>
                       <InputLabel>Action</InputLabel>
                       <Select
                         value={selectedAction}
                         onChange={(e) => setSelectedAction(e.target.value)}
                         label="Action"
                       >
                         <MenuItem value="">All Actions</MenuItem>
                         {actions.map((action) => (
                           <MenuItem key={action} value={action}>
                             {action}
                           </MenuItem>
                         ))}
                       </Select>
                     </FormControl>
                   </Box>
                   
                   <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
                     <FormControl fullWidth>
                       <InputLabel>By Recipient</InputLabel>
                       <Select
                         value={selectedRecipient}
                         onChange={(e) => setSelectedRecipient(e.target.value)}
                         label="By Recipient"
                       >
                         <MenuItem value="">All Recipients</MenuItem>
                         {users.map((user) => (
                           <MenuItem key={user.id} value={user.id}>
                             {user.name}
                           </MenuItem>
                         ))}
                       </Select>
                     </FormControl>
                   </Box>
                   
                   <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
                     <FormControl fullWidth>
                       <InputLabel>By Actor</InputLabel>
                       <Select
                         value={selectedActor}
                         onChange={(e) => setSelectedActor(e.target.value)}
                         label="By Actor"
                       >
                         <MenuItem value="">All Actors</MenuItem>
                         {users.map((user) => (
                           <MenuItem key={user.id} value={user.id}>
                             {user.name}
                           </MenuItem>
                         ))}
                       </Select>
                     </FormControl>
                   </Box>
                 </Box>
              </Box>
           </CardContent>
         </Card>

        {/* Table */}
        <Paper>
          <TableContainer>
            <Table>
                             <TableHead>
                 <TableRow>
                   <TableCell>Recipient</TableCell>
                   <TableCell>Actor</TableCell>
                   <TableCell>Action</TableCell>
                   <TableCell>Details</TableCell>
                   <TableCell>Timestamp</TableCell>
                   <TableCell align="center">Actions</TableCell>
                 </TableRow>
               </TableHead>
              <TableBody>
                                 {loading ? (
                   <TableRow>
                     <TableCell colSpan={6} align="center">
                       <CircularProgress />
                     </TableCell>
                   </TableRow>
                 ) : error ? (
                   <TableRow>
                     <TableCell colSpan={6} align="center">
                       <Alert severity="error">{error}</Alert>
                     </TableCell>
                   </TableRow>
                 ) : auditLogs.length === 0 ? (
                   <TableRow>
                     <TableCell colSpan={6} align="center">
                       No audit logs found
                     </TableCell>
                   </TableRow>
                ) : (
                                     auditLogs.map((log) => {
                     const details = parseDetails(log.details);
                     const recipientInfo = getRecipientInfo(log.details);
                     return (
                       <TableRow key={log.id} hover>
                         <TableCell>
                           <Box>
                             <Typography variant="body2" fontWeight="medium">
                               {recipientInfo.name}
                             </Typography>
                             <Typography variant="caption" color="text.secondary">
                               {recipientInfo.email}
                             </Typography>
                           </Box>
                         </TableCell>
                         <TableCell>
                           <Box>
                             <Typography variant="body2" fontWeight="medium">
                               {log.user.name}
                             </Typography>
                             <Typography variant="caption" color="text.secondary">
                               {log.user.email}
                             </Typography>
                           </Box>
                         </TableCell>
                        <TableCell>
                                                      <Chip
                             label={log.action}
                             color={(actionColors[log.action] as "warning" | "info" | "primary" | "default" | "success" | "secondary" | "error") || "default"}
                             size="small"
                           />
                        </TableCell>
                        <TableCell>
                                            <Typography variant="body2" noWrap sx={{ maxWidth: 200 }}>
                    {Object.keys(details).length > 0
                      ? Object.entries(details)
                          .slice(0, 2)
                          .map(([key, value]) => `${key}: ${String(value)}`)
                          .join(", ")
                      : "No details"}
                  </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {formatDate(log.createdAt)}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <IconButton
                            size="small"
                            onClick={() => handleViewDetails(log)}
                            color="primary"
                          >
                            <ViewIcon />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
          
          <TablePagination
            component="div"
            count={totalCount}
            page={page}
            onPageChange={handlePageChange}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleRowsPerPageChange}
            rowsPerPageOptions={[5, 10, 25, 50]}
          />
        </Paper>

        {/* Detail Dialog */}
        <Dialog
          open={detailDialogOpen}
          onClose={() => setDetailDialogOpen(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="h6">Audit Log Details</Typography>
              <IconButton onClick={() => setDetailDialogOpen(false)}>
                <CloseIcon />
              </IconButton>
            </Box>
          </DialogTitle>
                    <DialogContent>
            {selectedLog && (
              <Box>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                  <Box sx={{ flex: "1 1 300px", minWidth: 0 }}>
                    <Typography variant="subtitle2" color="text.secondary">
                      User
                    </Typography>
                    <Typography variant="body1" gutterBottom>
                      {selectedLog.user.name} ({selectedLog.user.email})
                    </Typography>
                  </Box>
                  
                  <Box sx={{ flex: "1 1 300px", minWidth: 0 }}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Action
                    </Typography>
                    <Chip
                      label={selectedLog.action}
                      color={(actionColors[selectedLog.action] as "warning" | "info" | "primary" | "default" | "success" | "secondary" | "error") || "default"}
                      sx={{ mt: 0.5 }}
                    />
                  </Box>
                  
                  <Box sx={{ flex: "1 1 100%" }}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Timestamp
                    </Typography>
                    <Typography variant="body1" gutterBottom>
                      {formatDate(selectedLog.createdAt)}
                    </Typography>
                  </Box>
                  
                  <Box sx={{ flex: "1 1 100%" }}>
                    <Divider sx={{ my: 2 }} />
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Details
                    </Typography>
                                         <Paper 
                       variant="outlined" 
                       sx={{ 
                         p: 2, 
                         bgcolor: (theme) => theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50',
                         color: (theme) => theme.palette.mode === 'dark' ? 'white' : 'text.primary'
                       }}
                     >
                       <pre style={{ 
                         margin: 0, 
                         whiteSpace: "pre-wrap", 
                         fontSize: "0.875rem", 
                         color: "inherit"
                       }}>
                         {JSON.stringify(parseDetails(selectedLog.details), null, 2)}
                       </pre>
                     </Paper>
                  </Box>
                </Box>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDetailDialogOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
} 