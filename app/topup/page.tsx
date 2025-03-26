"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import Combobox from "@/components/Combobox";
import axios from "axios";
import { User } from "@prisma/client";

interface UserOption {
  value: string;
  label: string;
}

export default function TopupPage() {
  const { status } = useSession();
  const [users, setUsers] = useState<UserOption[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);
  const [amount, setAmount] = useState("");
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!user) {
      const fetchUser = async () => {
        const res = await axios.get("/api/me");
        setUser(res.data.user);
      };
      fetchUser();
      return;
    }

    if (user.isAdmin) {
      const fetchUsers = async () => {
        const res = await axios.get("/api/users");
        const data = res.data as { id: string; email: string }[];

        const formatted = data.map((u) => ({
          value: u.id,
          label: u.email,
        }));

        setUsers(formatted);
      };

      fetchUsers();
    }
  }, [user]);

  const handleTopup = async () => {
    if (!selectedUser || !amount) return;

    const res = await fetch("/api/credits/topup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: selectedUser.value,
        amount: parseInt(amount),
      }),
    });

    if (res.ok) {
      toast.success(`Added ${amount} credits to ${selectedUser.label}`);
      setSelectedUser(null);
      setAmount("");
    } else {
      toast.error("Failed to top up credits");
    }
  };

  if (status === "loading") return null;

  if (!user?.isAdmin) {
    return (
      <div className="p-8 text-center text-red-600 font-semibold">
        Please contact support to purchase more credits.
      </div>
    );
  }

  return (
    <div className="p-8 max-w-xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Top Up User Credits</h1>

      <div className="space-y-2">
        <Combobox
          list={users}
          label="user"
          text="Select a User"
          onSelect={(selected) => setSelectedUser(selected)}
        />
      </div>

      <div className="space-y-2">
        <Label>Amount</Label>
        <Input
          type="number"
          min="1"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>

      <Button onClick={handleTopup} disabled={!selectedUser || !amount}>
        Top Up
      </Button>
    </div>
  );
}
