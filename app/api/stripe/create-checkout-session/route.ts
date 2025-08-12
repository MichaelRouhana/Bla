import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { hasPermission } from "@/utils/permissions";
import prisma from "@/lib/prisma";

function getStripe() {
  console.log("🔧 Checking Stripe environment variables...");
  console.log("STRIPE_SECRET_KEY exists:", !!process.env.STRIPE_SECRET_KEY);
  console.log("STRIPE_SECRET_KEY starts with sk_:", process.env.STRIPE_SECRET_KEY?.startsWith('sk_'));
  
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

export async function POST(req: Request) {
  console.log("🚀 Starting Stripe checkout session creation...");
  
  const permissions = ["topup:send"];
  const session = await getServerSession(authOptions);

  if (!session) {
    console.log("❌ No session found");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  
  console.log("✅ Session found for user:", session.user.email);

  const user = await prisma.user.findUnique({
    where: {
      email: session.user.email,
    },
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 403 });
  }

  if (
    !hasPermission(
      user.role.permissions.map((rp) => rp.permission.name),
      permissions
    )
  ) {
    return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
  }

  try {
    const { userId, amount } = await req.json();
    console.log("📝 Request data:", { userId, amount });

    if (!userId || !amount || amount < 1) {
      console.log("❌ Invalid input:", { userId, amount });
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    // Get user details for the receipt
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!targetUser) {
      console.log("❌ Target user not found:", userId);
      return NextResponse.json({ error: "Target user not found" }, { status: 404 });
    }

    console.log("✅ Target user found:", targetUser.email);
    console.log("🔧 Environment check - NEXTAUTH_URL:", process.env.NEXTAUTH_URL);

    // Create Stripe checkout session
    console.log("🔧 Initializing Stripe...");
    const stripe = getStripe();
    
    console.log("🔧 Creating checkout session...");
    
    // Get the base URL dynamically
    const baseUrl = process.env.NEXTAUTH_URL || 
                   (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');
    
    console.log("🔧 Using base URL:", baseUrl);
    
    const checkoutSession = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `Credits Top-up for ${targetUser.name || targetUser.email}`,
              description: `Add ${amount} credits to user account`,
            },
            unit_amount: amount * 100, // Convert to cents (assuming $1 = 1 credit)
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${baseUrl}/topup/success?session_id={CHECKOUT_SESSION_ID}&user_id=${userId}&amount=${amount}`,
      cancel_url: `${baseUrl}/topup?cancelled=true`,
      metadata: {
        userId: userId,
        amount: amount.toString(),
        adminUserId: user.id,
      },
    });

    console.log("✅ Checkout session created successfully:", checkoutSession.id);
    return NextResponse.json({ sessionId: checkoutSession.id });
  } catch (error) {
    console.error("❌ Stripe checkout session creation error:");
    console.error("Full error:", error);
    
    // Return more detailed error information
    let errorMessage = "Unknown error";
    let errorType = "UnknownError";
    
    if (error instanceof Error) {
      errorMessage = error.message;
      errorType = error.constructor.name;
    }
    
    return NextResponse.json(
      { 
        error: "Failed to create checkout session",
        details: errorMessage,
        type: errorType
      },
      { status: 500 }
    );
  }
} 