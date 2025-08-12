import prisma from './prisma';
import { sendMail } from './mailer';

export interface LowCreditsNotificationData {
  userId: string;
  email: string;
  name?: string;
  currentCredits: number;
  threshold: number;
}

/**
 * Checks if user has low credits and sends notification if needed
 * Includes 24-hour cooldown to prevent spam
 */
export async function checkAndSendLowCreditsNotification(userId: string): Promise<boolean> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        credits: true,
        lowCreditsThreshold: true,
        notifications: {
          where: {
            type: 'low_credits',
            createdAt: {
              gte: new Date(Date.now() - 60 * 60 * 1000) // Last 1 hour cooldown
            }
          }
        }
      }
    });

    if (!user) {
      console.error(`User not found: ${userId}`);
      return false;
    }

    // Check if credits are below threshold
    if (user.credits > user.lowCreditsThreshold) {
      return false;
    }

    // Check if notification was already sent in the last 24 hours
    if (user.notifications.length > 0) {
      return false;
    }

    // Send notification
    await sendLowCreditsNotification({
      userId: user.id,
      email: user.email,
      name: user.name || undefined,
      currentCredits: user.credits,
      threshold: user.lowCreditsThreshold
    });

    return true;
  } catch (error) {
    console.error('Error checking low credits notification:', error);
    return false;
  }
}

/**
 * Sends low credits notification via multiple channels
 */
export async function sendLowCreditsNotification(data: LowCreditsNotificationData): Promise<void> {
  try {
    // Create in-app notification (system notification)
    await prisma.notification.create({
      data: {
        title: 'Low Credits Alert',
        body: `You have estimated ${data.currentCredits} scans left. Top up now`,
        userId: data.userId,
        type: 'low_credits',
        status: 'unread'
      }
    });

    // Log audit event
    try {
      await prisma.auditLog.create({
        data: {
          action: 'Low credits notification sent',
          details: JSON.stringify({
            current_credits: data.currentCredits,
            threshold: data.threshold,
            scans_left: data.currentCredits,
          }),
          userId: data.userId
        }
      });
    } catch (error) {
      console.error("Error creating low credits audit log:", error);
    }

    // Send email notification
    try {
      await sendMail({
        to: data.email,
        subject: 'Low Credits Alert',
        text: `You have estimated ${data.currentCredits} scans left. Top up now: /topup`,
        html: `
          <p>You have estimated <strong>${data.currentCredits}</strong> scans left.</p>
          <p><a href="${process.env.NEXT_PUBLIC_APP_URL || ''}/topup">Top up now</a></p>
        `,
      });
    } catch (e) {
      console.warn('[MAILER] Failed to send low credits email', e);
    }

    console.log(`Low credits notification sent to user ${data.userId}`);
  } catch (error) {
    console.error('Error sending low credits notification:', error);
  }
}

/**
 * Sends email notification for low credits (placeholder implementation)
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function sendLowCreditsEmail(_data: { email: string; name?: string; currentCredits: number; threshold: number; }): Promise<void> {
  // TODO: Implement actual email sending logic
  // This could use services like SendGrid, AWS SES, or Nodemailer
  console.log(`[EMAIL] Low credits alert sent to ${_data.email}`);
  console.log(`[EMAIL] Current credits: ${_data.currentCredits}, Threshold: ${_data.threshold}`);
}

/**
 * Updates user's low credits threshold
 */
export async function updateUserLowCreditsThreshold(userId: string, newThreshold: number): Promise<boolean> {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { lowCreditsThreshold: newThreshold }
    });

    // Log audit event
    try {
      await prisma.auditLog.create({
        data: {
          action: 'Credit threshold updated',
          details: JSON.stringify({
            new_threshold: newThreshold,
          }),
          userId: userId
        }
      });
    } catch (error) {
      console.error("Error creating credit threshold audit log:", error);
    }

    return true;
  } catch (error) {
    console.error('Error updating low credits threshold:', error);
    return false;
  }
} 