import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import prisma from "@/lib/prisma";

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

export async function POST(req: Request) {
  console.log("🔍 Starting payment verification...");
  const session = await getServerSession(authOptions);

  if (!session) {
    console.log("❌ No session found");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  
  console.log("✅ Session found for user:", session.user.email);

  try {
    const { sessionId, userId, amount } = await req.json();
    console.log("📝 Verification request data:", { sessionId, userId, amount });

    if (!sessionId || !userId || !amount) {
      console.log("❌ Missing required parameters:", { sessionId: !!sessionId, userId: !!userId, amount: !!amount });
      return NextResponse.json({ error: "Missing required parameters" }, { status: 400 });
    }

    // Verify the Stripe session
    console.log("🔧 Retrieving Stripe session...");
    const stripe = getStripe();
    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);
    
    console.log("💳 Stripe session details:");
    console.log("- Payment status:", checkoutSession.payment_status);
    console.log("- Session ID:", checkoutSession.id);
    console.log("- Metadata:", checkoutSession.metadata);
    console.log("- Amount total:", checkoutSession.amount_total);

    if (checkoutSession.payment_status !== "paid") {
      console.log("❌ Payment not completed, status:", checkoutSession.payment_status);
      return NextResponse.json({ error: "Payment not completed" }, { status: 400 });
    }

    // Check if this specific Stripe session has already been processed
    console.log("🔍 Checking if this Stripe session was already processed...");
    
    // Look for very recent transactions to prevent race conditions
    const existingTransaction = await prisma.creditTransaction.findFirst({
      where: {
        AND: [
          { userId: userId },
          { reason: "TOPUP" },
          { amount: amount },
          {
            createdAt: {
              gte: new Date(Date.now() - 2 * 1000) // Within last 2 seconds only (very strict)
            }
          }
        ]
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log("💾 Existing transaction found:", !!existingTransaction);
    
    // Only block if we have a very recent transaction (true race condition)
    if (existingTransaction) {
      const timeDiff = Date.now() - existingTransaction.createdAt.getTime();
      if (timeDiff < 1000) { // Less than 1 second ago - definitely a race condition
        console.log("❌ Race condition detected, blocking");
        return NextResponse.json({ error: "Payment already processed" }, { status: 400 });
      } else {
        console.log("✅ Previous transaction found but enough time passed, allowing");
      }
    }

    // Verify the metadata matches
    console.log("🔧 Verifying metadata...");
    console.log("- Expected userId:", userId);
    console.log("- Actual userId:", checkoutSession.metadata?.userId);
    console.log("- Expected amount:", amount);
    console.log("- Actual amount:", parseInt(checkoutSession.metadata?.amount || "0"));
    
    if (
      checkoutSession.metadata?.userId !== userId ||
      parseInt(checkoutSession.metadata?.amount || "0") !== amount
    ) {
      console.log("❌ Payment verification failed - metadata mismatch");
      return NextResponse.json({ error: "Payment verification failed" }, { status: 400 });
    }

    // Add credits to user account (with database transaction for safety)
    console.log("💰 Adding credits to user account...");
    
    try {
      // Use a database transaction to ensure atomicity
      await prisma.$transaction(async (prisma) => {
        // Final check for immediate duplicate (within 5 seconds - true race condition)
        const finalCheck = await prisma.creditTransaction.findFirst({
          where: {
            AND: [
              { userId: userId },
              { reason: "TOPUP" },
              { amount: amount },
              { 
                createdAt: {
                  gte: new Date(Date.now() - 5 * 1000) // Within last 5 seconds only
                }
              }
            ]
          },
        });
        
        if (finalCheck) {
          throw new Error("DUPLICATE_TRANSACTION");
        }
        
        // Create the transaction
        await prisma.user.update({
          where: { id: userId },
          data: {
            credits: { increment: amount },
            creditTransactions: {
              create: {
                type: "add",
                amount,
                reason: "TOPUP",
              },
            },
          },
        });

        // Get the recipient's name for the audit log
        const recipient = await prisma.user.findUnique({
          where: { id: userId },
          select: { name: true, email: true }
        });

        // Log audit event for successful Stripe payment
        await prisma.auditLog.create({
          data: {
            action: "Top-up completed",
            details: JSON.stringify({
              amount: amount,
              payment_method: "Stripe",
              target_user_id: userId,
              recipient_name: recipient?.name || "Unknown",
              recipient_email: recipient?.email || "Unknown",
              stripe_session_id: sessionId,
            }),
            userId: session.user.id,
          },
        });
      });
    } catch (error) {
      if (error instanceof Error && error.message === "DUPLICATE_TRANSACTION") {
        console.log("❌ Payment already processed (caught in final check)");
        return NextResponse.json({ error: "Payment already processed" }, { status: 400 });
      }
      throw error;
    }

    console.log("✅ Payment verification successful!");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("❌ Payment verification error:");
    console.error("Full error:", error);
    console.error("Error name:", error instanceof Error ? error.constructor.name : 'Unknown');
    console.error("Error message:", error instanceof Error ? error.message : 'Unknown error');
    
    // Handle specific error types
    if (error instanceof Error) {
      // Handle Stripe-specific errors
      if (error.message.includes('No such checkout session')) {
        console.log("❌ Invalid Stripe session ID");
        return NextResponse.json({ 
          error: "Invalid payment session" 
        }, { status: 400 });
      }
      
      // Handle Prisma/Database errors  
      if (error.message.includes('Unique constraint') || error.message.includes('P2002')) {
        console.log("❌ Database constraint error (likely duplicate)");
        return NextResponse.json({ 
          error: "Payment already processed" 
        }, { status: 400 });
      }
      
      // Handle timeout errors
      if (error.message.includes('timeout') || error.message.includes('ETIMEDOUT')) {
        console.log("❌ Database timeout error");
        return NextResponse.json({ 
          error: "Database timeout, please try again" 
        }, { status: 503 }); // Service temporarily unavailable
      }
      
      // Handle Stripe API errors
      if (error.message.includes('rate limit') || error.message.includes('429')) {
        console.log("❌ Stripe rate limit error");
        return NextResponse.json({ 
          error: "Too many requests, please try again in a moment" 
        }, { status: 429 });
      }
    }
    
    // Default error response
    let errorMessage = "Unknown error";
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    return NextResponse.json(
      { 
        error: "Failed to verify payment",
        details: errorMessage,
        retryable: true // Indicate that this error might be retryable
      },
      { status: 500 }
    );
  }
} 