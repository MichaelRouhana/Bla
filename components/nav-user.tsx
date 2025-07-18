"use client";

import React from "react";
import {
  IconDotsVertical,
  IconLogout,
  IconNotification,
} from "@tabler/icons-react";
import {
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  Typography,
  Box,
  Divider,
} from "@mui/material";
import { useDrawer } from "@/context/DrawerContext";
import { signOut } from "next-auth/react";

export function NavUser({
  user,
}: {
  user: {
    name: string;
    email: string;
    avatar: string;
    permissions: string[];
  };
}) {
  const { isMobile } = useDrawer();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <List sx={{ p: 0 }}>
      <ListItem sx={{ p: 0 }}>
        <ListItemButton
          onClick={handleClick}
          sx={{
            justifyContent: "flex-start",
            backgroundColor: "#18181b",
            "&:hover": {
              backgroundColor: "#262626",
            },
            color: "#f2f2f2",
            borderRadius: 1,
            px: 2,
            py: 1.5,
            transition: "background-color 0.2s ease",
            boxShadow: "none",
            border: "none",
          }}
        >
          <Avatar
            src={user.avatar || "/placeholder.png"}
            alt={user.name}
            sx={{
              width: 32,
              height: 32,
              borderRadius: 1.5,
              mr: 2,
            }}
          >
            {user.name.substring(0, 2).toUpperCase()}
          </Avatar>
          
          <Box sx={{ flexGrow: 1, textAlign: "left" }}>
            <Typography
              variant="body2"
              noWrap
              sx={{
                fontWeight: 500,
                fontSize: "0.875rem",
                lineHeight: 1.2,
              }}
            >
              {user.name}
            </Typography>
            <Typography
              variant="caption"
              noWrap
              sx={{
                color: "text.secondary",
                fontSize: "0.75rem",
                lineHeight: 1.2,
              }}
            >
              {user.email}
            </Typography>
          </Box>
          
          <IconDotsVertical size={16} style={{ marginLeft: "auto" }} />
        </ListItemButton>

        <Menu
          anchorEl={anchorEl}
          open={open}
          onClose={handleClose}
          anchorOrigin={{
            vertical: isMobile ? "bottom" : "top",
            horizontal: "right",
          }}
          transformOrigin={{
            vertical: "top",
            horizontal: "right",
          }}
          PaperProps={{
            sx: {
              minWidth: 200,
              borderRadius: 2,
              mt: 1,
              bgcolor: "background.paper",
              boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.1)",
            },
          }}
        >
          {/* User info header */}
          <Box sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: "divider" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Avatar
                src={user.avatar}
                alt={user.name}
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: 1.5,
                }}
              >
                {user.name.substring(0, 2).toUpperCase()}
              </Avatar>
              <Box>
                <Typography
                  variant="body2"
                  noWrap
                  sx={{
                    fontWeight: 500,
                    fontSize: "0.875rem",
                    lineHeight: 1.2,
                  }}
                >
                  {user.name}
                </Typography>
                <Typography
                  variant="caption"
                  noWrap
                  sx={{
                    color: "text.secondary",
                    fontSize: "0.75rem",
                    lineHeight: 1.2,
                  }}
                >
                  {user.email}
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Menu items */}
          <MenuItem
            onClick={handleClose}
            sx={{
              py: 1,
              px: 2,
              "&:hover": {
                backgroundColor: "action.hover",
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>
              <IconNotification size={18} />
            </ListItemIcon>
            <ListItemText
              primary="Notifications"
              primaryTypographyProps={{
                fontSize: "0.875rem",
              }}
            />
          </MenuItem>

          <Divider />

          <MenuItem
            onClick={() => {
              handleClose();
              signOut();
            }}
            sx={{
              py: 1,
              px: 2,
              "&:hover": {
                backgroundColor: "action.hover",
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>
              <IconLogout size={18} />
            </ListItemIcon>
            <ListItemText
              primary="Log out"
              primaryTypographyProps={{
                fontSize: "0.875rem",
              }}
            />
          </MenuItem>
        </Menu>
      </ListItem>
    </List>
  );
}
