"use client";

import { User } from "@prisma/client";
import TopupForm from "./components/TopupForm";
import { useEffect, useState, Suspense } from "react";
import { useSession } from "next-auth/react";
import axios from "axios";
import { CircularProgress, Box } from "@mui/material";

function TopupContent() {
  const { data: session, status } = useSession();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "loading" || !session?.user.id) {
      setLoading(true);
      return;
    }

    // Check if user is admin (has user:create permission)
    const isAdmin = session?.user?.permissions?.includes("user:create") || false;

    if (isAdmin) {
      // Admin can see all users
      axios.get("/api/users").then((res) => {
        setUsers(res.data);
        setLoading(false);
      });
    } else {
      // Regular user gets their own data from the topup-specific endpoint
      axios.get("/api/user/current-for-topup").then((res) => {
        setUsers(res.data);
        setLoading(false);
      });
    }
  }, [session?.user.id, session?.user?.permissions, status]);

  // Show loading while session is loading or users are being fetched
  if (loading || status === "loading") {
    return (
      <Box 
        sx={{ 
          display: "flex", 
          justifyContent: "center", 
          alignItems: "center", 
          minHeight: "200px" 
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return <TopupForm users={users} />;
}

export default function TopupPage() {
  return (
    <Suspense 
      fallback={
        <Box 
          sx={{ 
            display: "flex", 
            justifyContent: "center", 
            alignItems: "center", 
            minHeight: "200px" 
          }}
        >
          <CircularProgress />
        </Box>
      }
    >
      <TopupContent />
    </Suspense>
  );
}
