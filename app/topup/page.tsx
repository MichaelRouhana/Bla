"use client";

import { User } from "@prisma/client";
import TopupForm from "./components/TopupForm";
import { useEffect, useState, Suspense } from "react";
import { useSession } from "next-auth/react";
import axios from "axios";
import { CircularProgress, Box } from "@mui/material";

function TopupContent() {
  const { data: session } = useSession();
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    if (!session?.user.id) return;

    axios.get("/api/users").then((res) => setUsers(res.data));
  }, [session?.user.id]);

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
