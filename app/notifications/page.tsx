"use client";

import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  Button,
  Divider,
  Alert,
  CircularProgress,
} from "@mui/material";
import {
  Notifications as NotificationsIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
} from "@mui/icons-material";
import axios from "axios";
import useRelativeTime from "../../hooks/useRelativeTime";
import { toast } from "@/components/ui/sonner";


interface Notification {
  id: string;
  title: string;
  body?: string;
  read: boolean;
  status: string;
  type?: string;
  createdAt: string;
}

// Helper to render relative time using a hook inside a component (keeps hooks order stable)
const RelativeTimeText: React.FC<{ dateISO: string }> = ({ dateISO }) => {
  const { label, tooltip } = useRelativeTime(dateISO);
  return (
    <Typography
      component="span"
      variant="caption"
      sx={{ color: "var(--muted-foreground)" }}
      title={tooltip}
    >
      {label}
    </Typography>
  );
};

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await axios.get("/api/notifications");
      setNotifications(response.data);
    } catch {
      toast.error("Failed to fetch notifications");
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      await axios.patch(`/api/notifications/${notificationId}`, {
        read: true,
        status: "read",
      });
      
      setNotifications(prev =>
        prev.map(notification =>
          notification.id === notificationId
            ? { ...notification, read: true, status: "read" }
            : notification
        )
      );
      
      toast.success("Notification marked as read");
    } catch {
      toast.error("Failed to mark notification as read");
    }
  };

  const markAllAsRead = async () => {
    try {
      await axios.patch("/api/notifications/mark-all-read");
      setNotifications(prev =>
        prev.map(notification => ({
          ...notification,
          read: true,
          status: "read",
        }))
      );
      toast.success("All notifications marked as read");
    } catch {
      toast.error("Failed to mark all notifications as read");
    }
  };

  const getNotificationIcon = (type?: string) => {
    switch (type) {
      case "low_credits":
        return <WarningIcon color="warning" />;
      case "scan_completed":
        return <CheckCircleIcon color="success" />;
      default:
        return <NotificationsIcon color="primary" />;
    }
  };

  // Relative time handled by hook per item

  const unreadCount = notifications.filter(n => !n.read).length;

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 4, width: '100%', backgroundColor: "var(--background)" }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold', color: "var(--foreground)", mb: 2 }}>
          Notifications
        </Typography>
        
        {unreadCount > 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            You have {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
          </Alert>
        )}
        
        {notifications.length > 0 && (
          <Box sx={{ mb: 2 }}>
            <Button
              variant="outlined"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              sx={{
                borderColor: "var(--border)",
                color: "var(--foreground)",
                "&:hover": {
                  borderColor: "var(--ring)",
                  backgroundColor: "var(--accent)",
                },
              }}
            >
              Mark all as read
            </Button>
          </Box>
        )}
      </Box>

      <Paper 
        elevation={1} 
        sx={{ 
          backgroundColor: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 2,
        }}
      >
        {notifications.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <NotificationsIcon sx={{ fontSize: 64, color: 'var(--muted-foreground)', mb: 2 }} />
            <Typography variant="h6" sx={{ color: "var(--muted-foreground)", mb: 1 }}>
              No notifications yet
            </Typography>
            <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
              You&apos;ll see important updates and alerts here
            </Typography>
          </Box>
        ) : (
          <List sx={{ p: 0 }}>
            {notifications.map((notification, index) => (
              <React.Fragment key={notification.id}>
                  <ListItem
                  sx={{
                    backgroundColor: notification.read ? 'var(--card)' : 'var(--accent)',
                    borderLeft: notification.read ? 'none' : '4px solid #f59e0b',
                    "&:hover": {
                      backgroundColor: notification.read ? 'var(--accent)' : 'var(--accent)',
                    },
                  }}
                >
                  <ListItemIcon>
                    {getNotificationIcon(notification.type)}
                  </ListItemIcon>

                  <ListItemText
                    primaryTypographyProps={{ component: 'div' }}
                    secondaryTypographyProps={{ component: 'div' }}
                    primary={
                      <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Typography
                          variant="subtitle1"
                          sx={{
                            fontWeight: notification.read ? 'normal' : 'bold',
                            color: "var(--foreground)",
                          }}
                        >
                          {notification.title}
                        </Typography>
                        {!notification.read && (
                          <Chip
                            label="New"
                            size="small"
                            color="warning"
                            sx={{ height: 20, fontSize: '0.75rem' }}
                          />
                        )}
                      </Box>
                    }
                    secondary={
                      <Box component="div">
                        {notification.body && (
                          <Typography
                            component="div"
                            variant="body2"
                            sx={{ color: "var(--muted-foreground)", mb: 1 }}
                          >
                            {notification.body}
                          </Typography>
                        )}
                        <Box component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <ScheduleIcon sx={{ fontSize: 16, color: 'var(--muted-foreground)' }} />
                          <RelativeTimeText dateISO={notification.createdAt} />
                        </Box>
                      </Box>
                    }
                  />
                  
                  {!notification.read && (
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => markAsRead(notification.id)}
                      sx={{
                        borderColor: "var(--border)",
                        color: "var(--foreground)",
                        "&:hover": {
                          borderColor: "var(--ring)",
                          backgroundColor: "var(--accent)",
                        },
                      }}
                    >
                      Mark as read
                    </Button>
                  )}
                </ListItem>
                {index < notifications.length - 1 && (
                  <Divider sx={{ borderColor: "var(--border)" }} />
                )}
              </React.Fragment>
            ))}
          </List>
        )}
      </Paper>
    </Box>
  );
};

export default NotificationsPage; 