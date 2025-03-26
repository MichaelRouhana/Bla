"use client";

import { Button } from "@/components/ui/button";
import axios from "axios";
import { useSession } from "next-auth/react";
import React from "react";

const page = () => {
  const { data: session } = useSession();
  if (!session?.user) return null;

  return (
    <Button
      onClick={() =>
        axios.post("/api/notifications", {
          title: "test",
          body: "this is a test",
          userId: session.user.id,
        })
      }
    >
      Send notification
    </Button>
  );
};

export default page;
