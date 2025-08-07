"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Box, Typography, CircularProgress, Alert } from "@mui/material";
import { CheckCircle } from "@mui/icons-material";

function TopupSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const [hasProcessed, setHasProcessed] = useState(false); // Prevent multiple requests
  const [isProcessing, setIsProcessing] = useState(false); // Track active processing

  useEffect(() => {
    if (hasProcessed || isProcessing) return; // Prevent multiple executions
    
    const sessionId = searchParams.get("session_id");
    const userId = searchParams.get("user_id");
    const amount = searchParams.get("amount");

    if (!sessionId || !userId || !amount) {
      setStatus("error");
      setMessage("Missing payment information. Please try again.");
      return;
    }

    console.log("🔍 Payment verification params:", { sessionId, userId, amount });
    setHasProcessed(true); // Set flag to prevent multiple requests
    setIsProcessing(true); // Mark as actively processing

    // Verify payment and add credits
    const processPayment = async () => {
      try {
        console.log("🔍 Starting payment verification process...");
        
        const response = await fetch("/api/stripe/verify-payment", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sessionId,
            userId,
            amount: parseInt(amount),
          }),
        });

        const responseData = await response.json();
        console.log("💳 Verification response:", response.status, responseData);

        if (response.ok) {
          console.log("✅ Payment verification successful");
          setStatus("success");
          setMessage(`Successfully added ${amount} credits to the user account!`);
          
          // Dispatch custom event to notify other components about credits update
          const creditsUpdateEvent = new CustomEvent('creditsUpdated', {
            detail: { 
              userId: userId, 
              amount: parseInt(amount) 
            }
          });
          window.dispatchEvent(creditsUpdateEvent);

          // Redirect to topup page after 3 seconds
          setTimeout(() => {
            router.push("/topup");
          }, 3000);
        } else if (response.status === 400 && responseData.error && (
          responseData.error.includes("already processed") || 
          responseData.error.includes("Payment already processed")
        )) {
          // Handle "already processed" as success since credits were likely added
          console.log("💰 Payment was already processed, treating as success");
          setStatus("success");
          setMessage(`Payment completed successfully! ${amount} credits have been added to your account.`);
          
          // Still dispatch the event and redirect
          const creditsUpdateEvent = new CustomEvent('creditsUpdated', {
            detail: { 
              userId: userId, 
              amount: parseInt(amount) 
            }
          });
          window.dispatchEvent(creditsUpdateEvent);

          setTimeout(() => {
            router.push("/topup");
          }, 3000);
        } else {
          // For 500 errors or other issues, retry once after a short delay
          if (response.status === 500) {
            console.log("⚠️ Server error, retrying in 2 seconds...");
            setTimeout(async () => {
              try {
                const retryResponse = await fetch("/api/stripe/verify-payment", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    sessionId,
                    userId,
                    amount: parseInt(amount),
                  }),
                });

                const retryData = await retryResponse.json();
                console.log("🔄 Retry response:", retryResponse.status, retryData);

                if (retryResponse.ok || (retryResponse.status === 400 && retryData.error?.includes("already processed"))) {
                  console.log("✅ Retry successful or already processed");
                  setStatus("success");
                  setMessage(`Payment verified successfully! ${amount} credits have been added.`);
                  
                  const creditsUpdateEvent = new CustomEvent('creditsUpdated', {
                    detail: { userId: userId, amount: parseInt(amount) }
                  });
                  window.dispatchEvent(creditsUpdateEvent);

                  setTimeout(() => router.push("/topup"), 3000);
                } else {
                  console.log("❌ Retry also failed:", retryData.error);
                  setStatus("error");
                  setMessage(retryData.error || "Failed to process payment after retry");
                }
              } catch (retryError) {
                console.error("❌ Retry error:", retryError);
                setStatus("error");
                setMessage("Payment verification failed after retry");
              } finally {
                setIsProcessing(false);
              }
            }, 2000);
            return; // Don't set error state yet, wait for retry
          } else {
            console.log("❌ Payment verification failed:", responseData.error);
            setStatus("error");
            setMessage(responseData.error || "Failed to process payment");
          }
        }
      } catch (error) {
        console.error("❌ Payment verification error:", error);
        setStatus("error");
        setMessage("Failed to verify payment");
      } finally {
        if (status !== "loading") { // Only set if we're not retrying
          setIsProcessing(false);
        }
      }
    };

    // Add a small delay to ensure the page is fully loaded
    setTimeout(processPayment, 100);
  }, [searchParams, router, hasProcessed, isProcessing, status]); // Add dependencies

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "50vh",
        p: 4,
        textAlign: "center",
        gap: 2,
      }}
    >
      {status === "loading" && (
        <>
          <CircularProgress />
          <Typography variant="h6">Processing your payment...</Typography>
        </>
      )}

      {status === "success" && (
        <>
          <CheckCircle sx={{ fontSize: 64, color: "success.main" }} />
          <Typography variant="h4" color="success.main">
            Payment Successful!
          </Typography>
          <Alert severity="success" sx={{ maxWidth: 400 }}>
            {message}
          </Alert>
          <Typography variant="body2" color="text.secondary">
            Redirecting you back to the topup page...
          </Typography>
        </>
      )}

      {status === "error" && (
        <>
          <Typography variant="h4" color="error">
            Payment Failed
          </Typography>
          <Alert severity="error" sx={{ maxWidth: 400 }}>
            {message}
          </Alert>
          <Typography 
            variant="body2" 
            color="primary" 
            sx={{ cursor: "pointer", textDecoration: "underline" }}
            onClick={() => router.push("/topup")}
          >
            Go back to topup page
          </Typography>
        </>
      )}
    </Box>
  );
}

export default function TopupSuccessPage() {
  return (
    <Suspense 
      fallback={
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "50vh",
            p: 4,
            textAlign: "center",
            gap: 2,
          }}
        >
          <CircularProgress />
          <Typography variant="h6">Loading...</Typography>
        </Box>
      }
    >
      <TopupSuccessContent />
    </Suspense>
  );
} 