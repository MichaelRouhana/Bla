"use client";

import Combobox from "@/components/Combobox";
import { Button, TextField, Typography, Box, Stack, Alert } from "@mui/material";
import { User } from "@prisma/client";
import React, { useMemo, useState, useEffect } from "react";
import { toast } from "@/components/ui/sonner";
import { useSearchParams } from "next/navigation";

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
  const [showCancelledMessage, setShowCancelledMessage] = useState(false);
  const searchParams = useSearchParams();
  
  const userOptions: UserOption[] = useMemo(() => {
    return users.map((user) => ({
      value: user.id,
      label: user.name ?? user.email, // fallback in case name is null
    }));
  }, [users]);

  useEffect(() => {
    // Check if user was redirected back from a cancelled checkout
    if (searchParams.get("cancelled") === "true") {
      setShowCancelledMessage(true);
      // Hide the message after 5 seconds
      setTimeout(() => setShowCancelledMessage(false), 5000);
    }
  }, [searchParams]);

  const handleTopup = async () => {
    if (!selectedUser || !amount) return;

    try {
      // Create Stripe checkout session
      const res = await fetch("/api/stripe/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedUser.value,
          amount: parseInt(amount),
        }),
      });

      if (res.ok) {
        const { sessionId } = await res.json();
        
        // Redirect to Stripe checkout
        const stripe = (await import("@stripe/stripe-js")).loadStripe(
          process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
        );
        
        const stripeInstance = await stripe;
        if (stripeInstance) {
          const { error } = await stripeInstance.redirectToCheckout({
            sessionId: sessionId,
          });
          
          if (error) {
            console.error("Stripe redirect error:", error);
            toast.error("Failed to redirect to checkout");
          }
        } else {
          toast.error("Failed to load Stripe");
        }
      } else {
        const errorData = await res.json();
        toast.error(errorData.error || "Failed to create checkout session");
      }
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error("Failed to create checkout session");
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
      <Typography variant="h4" component="h1" sx={{ fontWeight: "bold", color: "var(--foreground)" }}>
        Top Up User Credits
      </Typography>

      {showCancelledMessage && (
        <Alert severity="info" onClose={() => setShowCancelledMessage(false)}>
          Payment was cancelled. You can try again anytime.
        </Alert>
      )}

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
        sx={{
          "& .MuiInputLabel-root": {
            color: "var(--foreground)",
          },
          "& .MuiOutlinedInput-root": {
            backgroundColor: "var(--input)",
            "& fieldset": {
              borderColor: "var(--border)",
            },
            "&:hover fieldset": {
              borderColor: "var(--ring)",
            },
            "&.Mui-focused fieldset": {
              borderColor: "var(--ring)",
            },
            "& input": {
              color: "var(--foreground)",
            },
            "& input::placeholder": {
              color: "var(--muted-foreground)",
              opacity: 0.7,
            },
          },
        }}
      />

                <Button
            variant="contained"
            onClick={handleTopup}
            disabled={!selectedUser || !amount}
            sx={{ 
              alignSelf: "flex-start",
              backgroundColor: "var(--primary)",
              color: "var(--primary-foreground)",
              fontWeight: "bold",
              "&:hover": {
                backgroundColor: "var(--primary)",
                opacity: 0.8,
              },
              "&:disabled": {
                backgroundColor: "var(--muted)",
                color: "var(--muted-foreground)",
              },
            }}
          >
        Proceed to Payment (${amount || "0"})
      </Button>
    </Box>
  );
};

export default TopupForm;
