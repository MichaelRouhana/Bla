"use client";

import Combobox from "@/components/Combobox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User } from "@prisma/client";
import React, { useMemo, useState } from "react";
import { toast } from "sonner";

interface TopupFormProps {
  currentUser: User;
  users: User[];
}

interface UserOption {
  value: string;
  label: string;
}

const TopupForm: React.FC<TopupFormProps> = ({ currentUser, users }) => {
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);
  const [amount, setAmount] = useState("");
  const userOptions: UserOption[] = useMemo(() => {
    return users.map((user) => ({
      value: user.id,
      label: user.name ?? user.email, // fallback in case name is null
    }));
  }, [users, currentUser]);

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
      setAmount("");
    } else {
      toast.error("Failed to top up credits");
    }
  };

  return (
    <div className="p-8 max-w-xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Top Up User Credits</h1>

      <div className="space-y-2">
        <Combobox
          list={userOptions}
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
};

export default TopupForm;
