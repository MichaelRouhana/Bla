import prisma from "@/lib/prisma";
import { checkAndSendLowCreditsNotification } from "@/lib/lowCreditsNotification";

export interface CreditDeductionOptions {
  userId: string;
  amount: number;
  reason: string;
  checkLowCredits?: boolean;
}

export async function deductCredits(options: CreditDeductionOptions): Promise<boolean> {
  const { userId, amount, reason, checkLowCredits = true } = options;

  try {
    // Use a transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      // Get current user credits
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { credits: true, lowCreditsThreshold: true },
      });

      if (!user) {
        throw new Error("User not found");
      }

      if (user.credits < amount) {
        throw new Error("Insufficient credits");
      }

      // Deduct credits
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          credits: { decrement: amount },
          creditTransactions: {
            create: {
              type: "deduct",
              amount,
              reason: reason as any, // Cast to match the enum
            },
          },
        },
        select: { credits: true, lowCreditsThreshold: true },
      });

      // Log audit event for credit deduction
      try {
        await tx.auditLog.create({
          data: {
            action: "Credits deducted",
            details: JSON.stringify({
              amount: amount,
              reason: reason,
              remaining_credits: updatedUser.credits,
            }),
            userId: userId,
          },
        });
      } catch (error) {
        console.error("Error creating credit deduction audit log:", error);
      }

      return updatedUser;
    });

    // Check for low credits notification after successful deduction
    if (checkLowCredits) {
      try {
        await checkAndSendLowCreditsNotification(userId);
      } catch (error) {
        console.error("Error checking low credits after deduction:", error);
        // Don't fail the deduction if notification fails
      }
    }

    return true;
  } catch (error) {
    console.error("Error deducting credits:", error);
    throw error;
  }
}

export async function addCredits(userId: string, amount: number, reason: string = "TOPUP"): Promise<boolean> {
  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        credits: { increment: amount },
        creditTransactions: {
          create: {
            type: "add",
            amount,
            reason: reason as any,
          },
        },
      },
      select: { credits: true },
    });

    // Log audit event for credit addition
    try {
      await prisma.auditLog.create({
        data: {
          action: "Credits added",
          details: JSON.stringify({
            amount: amount,
            reason: reason,
            total_credits: updatedUser.credits,
          }),
          userId: userId,
        },
      });
    } catch (error) {
      console.error("Error creating credit addition audit log:", error);
    }

    return true;
  } catch (error) {
    console.error("Error adding credits:", error);
    throw error;
  }
}

export async function getUserCredits(userId: string): Promise<{ credits: number; threshold: number } | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { credits: true, lowCreditsThreshold: true },
    });

    return user ? { credits: user.credits, threshold: user.lowCreditsThreshold } : null;
  } catch (error) {
    console.error("Error getting user credits:", error);
    return null;
  }
} 