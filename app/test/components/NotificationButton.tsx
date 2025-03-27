"use client";

import { Button } from "@/components/ui/button";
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

  return <Button onClick={handleClick}>Send notification</Button>;
};

export default NotificationButton;
