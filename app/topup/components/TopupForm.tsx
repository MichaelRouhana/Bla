"use client";

import Combobox from "@/components/Combobox";
import { Button, TextField, Typography, Box, Stack, Alert, CircularProgress } from "@mui/material";
import { User } from "@prisma/client";
import React, { useMemo, useState, useEffect } from "react";
import { toast } from "@/components/ui/sonner";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import LowCreditsAlert from "@/components/LowCreditsAlert";
import axios from "axios";

interface TopupFormProps {
  users: User[];
}

interface UserOption {
  value: string;
  label: string;
}

const TopupForm: React.FC<TopupFormProps> = ({ users }) => {
  const { data: session, status } = useSession();
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);
  const [amount, setAmount] = useState("");
  const [showCancelledMessage, setShowCancelledMessage] = useState(false);
  const [credits, setCredits] = useState<number | null>(null);
  const [threshold, setThreshold] = useState<number | null>(null);
  const searchParams = useSearchParams();
  
  // Check if current user is admin (has user management permissions)
  const isAdmin = useMemo(() => {
    return session?.user?.permissions?.includes("user:create") || false;
  }, [session?.user?.permissions]);

  const userOptions: UserOption[] = useMemo(() => {
    if (isAdmin) {
      // Admin sees all users
      return users.map((user) => ({
        value: user.id,
        label: user.name ?? user.email,
      }));
    } else {
      // Regular user only sees themselves
      const currentUser = users.find(user => user.email === session?.user?.email);
      return currentUser ? [{
        value: currentUser.id,
        label: currentUser.name ?? currentUser.email,
      }] : [];
    }
  }, [users, isAdmin, session?.user?.email]);

  useEffect(() => {
    // Check if user was redirected back from a cancelled checkout
    if (searchParams.get("cancelled") === "true") {
      setShowCancelledMessage(true);
      // Hide the message after 5 seconds
      setTimeout(() => setShowCancelledMessage(false), 5000);
    }
    
    // Handle any other error parameters that might be passed
    const error = searchParams.get("error");
    if (error) {
      toast.error(`Payment error: ${error}`);
    }
  }, [searchParams]);

  // Auto-select current user for admins, or auto-select the only option for regular users
  useEffect(() => {
    if (isAdmin && session?.user?.id && userOptions.length > 0) {
      // For admins, auto-select their own account in the dropdown by user ID
      const currentUser = userOptions.find(option => option.value === session.user.id);
      if (currentUser) {
        console.log("🔧 Auto-selecting admin user:", currentUser.label);
        setSelectedUser(currentUser);
      } else {
        console.log("⚠️ Could not find admin user in options. Session ID:", session.user.id, "Available options:", userOptions.map(u => ({ id: u.value, label: u.label })));
      }
    } else if (!isAdmin && userOptions.length > 0) {
      // For regular users, auto-select their account (only option)
      console.log("🔧 Auto-selecting regular user:", userOptions[0].label);
      setSelectedUser(userOptions[0]);
    }
  }, [isAdmin, session?.user?.id, userOptions]);

  // Fetch user credits and threshold
  useEffect(() => {
    if (session?.user?.id) {
      axios.get(`/api/user/get-by-id/${session.user.id}`).then((r) => {
        setCredits(r.data.credits);
        setThreshold(r.data.lowCreditsThreshold ?? 5);
      });
    }
  }, [session?.user?.id]);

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

  // Show loading while session is loading
  if (status === "loading") {
    return (
      <Box
        sx={{
          p: 4,
          maxWidth: 576,
          mx: "auto",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "200px",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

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
        {isAdmin ? "Top Up User Credits" : "Top Up My Credits"}
      </Typography>

      {/* Low Credits Alert */}
      {credits !== null && threshold !== null && (
        <LowCreditsAlert 
          currentCredits={credits} 
          threshold={threshold} 
          variant="banner" 
        />
      )}

      {showCancelledMessage && (
        <Alert severity="info" onClose={() => setShowCancelledMessage(false)}>
          Payment was cancelled. You can try again anytime.
        </Alert>
      )}

      {isAdmin ? (
        <Stack spacing={2}>
          <Combobox
            list={userOptions}
            label="user"
            text="Select a User"
            value={selectedUser}
            onSelect={(selected) => setSelectedUser(selected)}
          />
        </Stack>
      ) : (
        // For regular users, show who they're topping up for
        selectedUser && (
          <Box sx={{ 
            p: 2, 
            bgcolor: "var(--card)", 
            border: "1px solid var(--border)", 
            borderRadius: 1,
            color: "var(--foreground)"
          }}>
            <Typography variant="body2" sx={{ color: "var(--muted-foreground)" }}>
              Topping up credits for:
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: "medium" }}>
              {selectedUser.label}
            </Typography>
          </Box>
        )
      )}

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
