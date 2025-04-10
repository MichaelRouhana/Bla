"use client";

import { User } from "@prisma/client";
import TopupForm from "./components/TopupForm";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import axios from "axios";

export default function TopupPage() {
  const { data: session } = useSession();
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    if (!session?.user.id) return;

    axios.get("/api/users").then((res) => setUsers(res.data));
  }, [session?.user.id]);

  return <TopupForm users={users} />;
}
