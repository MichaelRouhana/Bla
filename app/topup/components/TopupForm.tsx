"use client";

import Combobox from "@/components/Combobox";
import { Button, TextField, Typography, Box, Stack } from "@mui/material";
import { User } from "@prisma/client";
import React, { useMemo, useState } from "react";
import { toast } from "@/components/ui/sonner";

interface TopupFormProps {
  users: User[];
}

interface UserOption {
  value: string;
  label: string;
}

const TopupForm: React.FC<TopupFormProps> = ({ users }) => {
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);
  const [amount, setAmount] = useState("");
  const userOptions: UserOption[] = useMemo(() => {
    return users.map((user) => ({
      value: user.id,
      label: user.name ?? user.email, // fallback in case name is null
    }));
  }, [users]);

  const handleTopup = async () => {
    if (!selectedUser || !amount) return;

    try {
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
        
        // Manually trigger credits refresh using custom browser event
        console.log("🔄 Triggering credits refresh after topup...");
        
        // Dispatch custom event to notify other components about credits update
        const creditsUpdateEvent = new CustomEvent('creditsUpdated', {
          detail: { 
            userId: selectedUser.value, 
            amount: parseInt(amount) 
          }
        });
        window.dispatchEvent(creditsUpdateEvent);
        
        console.log("✅ Dispatched creditsUpdated event");
      } else {
        const errorData = await res.json();
        toast.error(errorData.error || "Failed to top up credits");
      }
    } catch (error) {
      console.error("Topup error:", error);
      toast.error("Failed to top up credits");
    }
  };

  return (
    <Box
      sx={{
        p: 4,
        maxWidth: 576, // equivalent to max-w-xl (36rem = 576px)
        mx: "auto",
        display: "flex",
        flexDirection: "column",
        gap: 3, // equivalent to space-y-6
      }}
    >
      <Typography variant="h4" component="h1" sx={{ fontWeight: "bold" }}>
        Top Up User Credits
      </Typography>

      <Stack spacing={2}>
        <Combobox
          list={userOptions}
          label="user"
          text="Select a User"
          onSelect={(selected) => setSelectedUser(selected)}
        />
      </Stack>

      <TextField
        label="Amount"
        type="number"
        inputProps={{ min: 1 }}
        value={amount}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAmount(e.target.value)}
        fullWidth
      />

      <Button
        variant="contained"
        onClick={handleTopup}
        disabled={!selectedUser || !amount}
        sx={{ alignSelf: "flex-start" }}
      >
        Top Up
      </Button>
    </Box>
  );
};

export default TopupForm;
