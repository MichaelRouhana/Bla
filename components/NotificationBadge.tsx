"use client";

import React, { useEffect, useState } from "react";
import {
  Badge,
  IconButton,
  Menu,
  MenuItem,
  Typography,
  Box,
  Divider,
  Button,
} from "@mui/material";
import {
  Notifications as NotificationsIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
} from "@mui/icons-material";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import axios from "axios";

interface Notification {
  id: string;
  title: string;
  body?: string;
  type?: string;
  read: boolean;
  status: string;
  createdAt: string;
}

const NotificationBadge: React.FC = () => {
  const { data: session } = useSession();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  useEffect(() => {
    if (session?.user?.id) {
      fetchNotifications();
    }
  }, [session?.user?.id]);

  const fetchNotifications = async () => {
    try {
      const response = await axios.get("/api/notifications");
      const allNotifications = response.data;
      const unread = allNotifications.filter((n: Notification) => !n.read);
      
      setNotifications(allNotifications.slice(0, 5)); // Show only 5 most recent
      setUnreadCount(unread.length);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleViewAll = () => {
    handleClose();
    router.push("/notifications");
  };

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await axios.patch(`/api/notifications/${notificationId}`, {
        read: true,
        status: "read",
      });
      
      // Update local state
      setNotifications(prev =>
        prev.map(notification =>
          notification.id === notificationId
            ? { ...notification, read: true }
            : notification
        )
      );
      
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const getNotificationIcon = (type?: string) => {
    switch (type) {
      case "low_credits":
        return <WarningIcon color="warning" sx={{ fontSize: 20 }} />;
      case "scan_completed":
        return <CheckCircleIcon color="success" sx={{ fontSize: 20 }} />;
      default:
        return <NotificationsIcon color="primary" sx={{ fontSize: 20 }} />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return "Just now";
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  return (
    <>
      <IconButton
        onClick={handleClick}
        sx={{
          color: "var(--foreground)",
          "&:hover": {
            backgroundColor: "var(--accent)",
          },
        }}
      >
        <Badge badgeContent={unreadCount} color="warning" max={99}>
          <NotificationsIcon />
        </Badge>
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        PaperProps={{
          sx: {
            backgroundColor: "var(--popover)",
            color: "var(--popover-foreground)",
            border: "1px solid var(--border)",
            borderRadius: 2,
            minWidth: 320,
            maxHeight: 400,
            overflow: "auto",
          },
        }}
      >
        <Box sx={{ p: 2, borderBottom: "1px solid var(--border)" }}>
          <Typography variant="h6" sx={{ fontWeight: "bold", color: "var(--foreground)" }}>
            Notifications
          </Typography>
          {unreadCount > 0 && (
            <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
              {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
            </Typography>
          )}
        </Box>

        {notifications.length === 0 ? (
          <MenuItem disabled>
            <Box sx={{ color: "var(--muted-foreground)", textAlign: "center", width: "100%" }}>
              <Typography variant="body2">No notifications</Typography>
            </Box>
          </MenuItem>
        ) : (
          notifications.map((notification, index) => (
              <MenuItem
                key={notification.id}
                sx={{
                  display: "block",
                  py: 1.5,
                  px: 2,
                  borderBottom: index < notifications.length - 1 ? "1px solid var(--border)" : "none",
                  "&:hover": {
                    backgroundColor: "var(--accent)",
                  },
                }}
              >
                <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}>
                  {getNotificationIcon(notification.type)}
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: notification.read ? "normal" : "bold",
                        color: "var(--foreground)",
                        mb: 0.5,
                      }}
                    >
                      {notification.title}
                    </Typography>
                    {notification.body && (
                      <Typography
                        variant="caption"
                        sx={{
                          color: "var(--muted-foreground)",
                          display: "block",
                          mb: 0.5,
                          lineHeight: 1.4,
                        }}
                      >
                        {notification.body}
                      </Typography>
                    )}
                    <Typography
                      variant="caption"
                      sx={{ color: "var(--muted-foreground)" }}
                    >
                      {formatDate(notification.createdAt)}
                    </Typography>
                  </Box>
                  {!notification.read && (
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMarkAsRead(notification.id);
                      }}
                      sx={{
                        fontSize: "0.75rem",
                        minWidth: "auto",
                        px: 1,
                        py: 0.5,
                        borderColor: "var(--border)",
                        color: "var(--foreground)",
                        "&:hover": {
                          borderColor: "var(--ring)",
                          backgroundColor: "var(--accent)",
                        },
                      }}
                    >
                      Mark read
                    </Button>
                  )}
                </Box>
                </MenuItem>
            ))
        )}

        <Divider sx={{ borderColor: "var(--border)" }} />
        
        <MenuItem
          onClick={handleViewAll}
          sx={{
            justifyContent: "center",
            py: 1.5,
            "&:hover": {
              backgroundColor: "var(--accent)",
            },
          }}
        >
          <Typography variant="body2" sx={{ color: "var(--foreground)", fontWeight: "medium" }}>
            View All Notifications
          </Typography>
        </MenuItem>
      </Menu>
    </>
  );
};

export default NotificationBadge; 