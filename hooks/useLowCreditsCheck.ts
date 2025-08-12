import { useCallback } from 'react';
import { checkAndSendLowCreditsNotification } from '@/lib/lowCreditsNotification';

export const useLowCreditsCheck = () => {
  const checkLowCredits = useCallback(async (userId: string) => {
    try {
      const notificationSent = await checkAndSendLowCreditsNotification(userId);
      return notificationSent;
    } catch (error) {
      console.error('Error checking low credits:', error);
      return false;
    }
  }, []);

  return { checkLowCredits };
}; 