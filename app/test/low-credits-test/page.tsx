"use client";

import React, { useState } from "react";
import {
  Box,
  Typography,
  Button,
  Paper,
  TextField,
  Alert,
} from "@mui/material";
import {
  Warning as WarningIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
} from "@mui/icons-material";
import axios from "axios";
import { toast } from "@/components/ui/sonner";
import { useSession } from "next-auth/react";
import LowCreditsAlert from "@/components/LowCreditsAlert";

const LowCreditsTestPage = () => {
  const { data: session } = useSession();
  const [currentCredits, setCurrentCredits] = useState<number>(0);
  const [threshold, setThreshold] = useState<number>(5);
  const [loading, setLoading] = useState(false);

  const fetchUserCredits = async () => {
    if (!session?.user?.id) return;
    
    try {
      setLoading(true);
      const response = await axios.get(`/api/user/get-by-id/${session.user.id}`);
      const user = response.data;
      setCurrentCredits(user.credits);
      setThreshold(user.lowCreditsThreshold);
    } catch {
      toast.error("Failed to fetch user credits");
    } finally {
      setLoading(false);
    }
  };

  const updateCredits = async (amount: number) => {
    if (!session?.user?.id) return;
    
    try {
      setLoading(true);
      await axios.patch(`/api/user/update`, {
        credits: currentCredits + amount,
      });
      setCurrentCredits(prev => prev + amount);
      toast.success(`Credits ${amount > 0 ? 'added' : 'deducted'}: ${Math.abs(amount)}`);
    } catch {
      toast.error("Failed to update credits");
    } finally {
      setLoading(false);
    }
  };

  const updateThreshold = async () => {
    if (!session?.user?.id) return;
    
    try {
      setLoading(true);
      await axios.patch(`/api/user/update-low-credits-threshold`, {
        threshold: threshold,
      });
      toast.success("Threshold updated successfully");
    } catch {
      toast.error("Failed to update threshold");
    } finally {
      setLoading(false);
    }
  };

  const testLowCreditsNotification = async () => {
    if (!session?.user?.id) return;
    
    try {
      setLoading(true);
      await axios.post("/api/notifications", {
        title: "Test Low Credits Alert",
        body: "This is a test notification for low credits.",
        type: "low_credits",
        userId: session.user.id,
      });
      toast.success("Test notification sent");
    } catch {
      toast.error("Failed to send test notification");
    } finally {
      setLoading(false);
    }
  };

  const isLowCredits = currentCredits <= threshold;

  return (
    <Box sx={{ p: 4, width: '100%', backgroundColor: "var(--background)" }}>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold', color: "var(--foreground)", mb: 4 }}>
        Low Credits Notification System Test
      </Typography>

      {/* Low Credits Alert Component Test */}
      <Paper elevation={1} sx={{ p: 3, mb: 4, backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
        <Typography variant="h6" sx={{ mb: 2, color: "var(--foreground)" }}>
          Low Credits Alert Component
        </Typography>
        <LowCreditsAlert 
          currentCredits={currentCredits} 
          threshold={threshold} 
          variant="banner" 
        />
      </Paper>

      {/* Current Status */}
      <Paper elevation={1} sx={{ p: 3, mb: 4, backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
        <Typography variant="h6" sx={{ mb: 2, color: "var(--foreground)" }}>
          Current Status
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <Button
            variant="outlined"
            onClick={fetchUserCredits}
            disabled={loading}
            sx={{
              borderColor: "var(--border)",
              color: "var(--foreground)",
              "&:hover": {
                borderColor: "var(--ring)",
                backgroundColor: "var(--accent)",
              },
            }}
          >
            Refresh Credits
          </Button>
        </Box>

        <Box sx={{ display: 'flex', gap: 4, mb: 3 }}>
          <Box>
            <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
              Current Credits
            </Typography>
            <Typography variant="h4" sx={{ color: "var(--foreground)", fontWeight: 'bold' }}>
              {currentCredits}
            </Typography>
          </Box>
          
          <Box>
            <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
              Threshold
            </Typography>
            <Typography variant="h4" sx={{ color: "var(--foreground)", fontWeight: 'bold' }}>
              {threshold}
            </Typography>
          </Box>
        </Box>

        {isLowCredits && (
          <Alert severity="warning" icon={<WarningIcon />} sx={{ mb: 2 }}>
            Low credits detected! Current credits ({currentCredits}) are at or below threshold ({threshold}).
          </Alert>
        )}
      </Paper>

      {/* Credit Management */}
      <Paper elevation={1} sx={{ p: 3, mb: 4, backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
        <Typography variant="h6" sx={{ mb: 2, color: "var(--foreground)" }}>
          Credit Management
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => updateCredits(1)}
            disabled={loading}
            sx={{
              backgroundColor: "#10b981",
              color: "#ffffff",
              fontWeight: "600",
              "&:hover": {
                backgroundColor: "#059669",
              },
            }}
          >
            Add 1 Credit
          </Button>
          
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => updateCredits(5)}
            disabled={loading}
            sx={{
              backgroundColor: "#10b981",
              color: "#ffffff",
              fontWeight: "600",
              "&:hover": {
                backgroundColor: "#059669",
              },
            }}
          >
            Add 5 Credits
          </Button>
          
          <Button
            variant="contained"
            color="error"
            startIcon={<RemoveIcon />}
            onClick={() => updateCredits(-1)}
            disabled={loading}
          >
            Deduct 1 Credit
          </Button>
          
          <Button
            variant="contained"
            color="error"
            startIcon={<RemoveIcon />}
            onClick={() => updateCredits(-5)}
            disabled={loading}
          >
            Deduct 5 Credits
          </Button>
        </Box>
      </Paper>

      {/* Threshold Management */}
      <Paper elevation={1} sx={{ p: 3, mb: 4, backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
        <Typography variant="h6" sx={{ mb: 2, color: "var(--foreground)" }}>
          Threshold Management
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField
            label="Low Credits Threshold"
            type="number"
            value={threshold}
            onChange={(e) => setThreshold(parseInt(e.target.value) || 5)}
            InputProps={{ inputProps: { min: 1, max: 100 } }}
            sx={{ 
              minWidth: 200,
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
              },
            }}
          />
          
          <Button
            variant="contained"
            onClick={updateThreshold}
            disabled={loading}
            sx={{
              backgroundColor: "#10b981",
              color: "#ffffff",
              fontWeight: "600",
              "&:hover": {
                backgroundColor: "#059669",
              },
            }}
          >
            Update Threshold
          </Button>
        </Box>
      </Paper>

      {/* Notification Testing */}
      <Paper elevation={1} sx={{ p: 3, backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
        <Typography variant="h6" sx={{ mb: 2, color: "var(--foreground)" }}>
          Notification Testing
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="outlined"
            onClick={testLowCreditsNotification}
            disabled={loading}
            sx={{
              borderColor: "var(--border)",
              color: "var(--foreground)",
              "&:hover": {
                borderColor: "var(--ring)",
                backgroundColor: "var(--accent)",
              },
            }}
          >
            Send Test Notification
          </Button>
          
          <Button
            variant="outlined"
            onClick={() => window.open('/notifications', '_blank')}
            sx={{
              borderColor: "var(--border)",
              color: "var(--foreground)",
              "&:hover": {
                borderColor: "var(--ring)",
                backgroundColor: "var(--accent)",
              },
            }}
          >
            View Notifications Page
          </Button>
        </Box>
      </Paper>

      {/* Instructions */}
      <Paper elevation={1} sx={{ p: 3, mt: 4, backgroundColor: 'var(--card)', border: '1px solid var(--border)' }}>
        <Typography variant="h6" sx={{ mb: 2, color: "var(--foreground)" }}>
          Testing Instructions
        </Typography>
        
        <Box sx={{ color: "var(--muted-foreground)" }}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            1. <strong>Refresh Credits</strong> to see your current credit status
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            2. <strong>Deduct credits</strong> to bring your balance below the threshold
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            3. <strong>Observe the Low Credits Alert</strong> component above
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            4. <strong>Send test notifications</strong> to verify the notification system
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            5. <strong>Check the notifications page</strong> to see all notifications
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            6. <strong>Adjust the threshold</strong> to test different scenarios
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

export default LowCreditsTestPage; 