"use client";

import { Button } from "@mui/material";
import axios from "axios";
import React from "react";

interface NotificationButtonProps {
  userId: string;
}

const NotificationButton: React.FC<NotificationButtonProps> = ({ userId }) => {
  const handleClick = async () => {
    await axios.post("/api/notifications", {
      title: "Test",
      body: "This is a test",
      userId: userId,
    });
  };

  return (
    <Button 
      onClick={handleClick}
      sx={{
        backgroundColor: "#b2ff94", // Primary green to match design system
        color: "#000",
        fontWeight: 500,
        fontSize: "0.875rem",
        borderRadius: "6px",
        textTransform: "none",
        height: "2.25rem",
        paddingX: "1rem",
        paddingY: "0.5rem",
        boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        "&:hover": {
          backgroundColor: "#a1f082",
        },
      }}
    >
      Send notification
    </Button>
  );
};

export default NotificationButton;
