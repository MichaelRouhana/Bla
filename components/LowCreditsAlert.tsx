'use client';

import React from 'react';
import { Alert, AlertTitle, Button, Card, CardContent, Typography, Box } from '@mui/material';
import { Warning as WarningIcon, AccountBalanceWallet as WalletIcon } from '@mui/icons-material';
import Link from 'next/link';

interface LowCreditsAlertProps {
  currentCredits: number;
  threshold: number;
  variant?: 'banner' | 'card';
  className?: string;
}

export default function LowCreditsAlert({ 
  currentCredits, 
  threshold, 
  variant = 'banner',
  className = '' 
}: LowCreditsAlertProps) {
  // Don't show if credits are above threshold
  if (currentCredits > threshold) {
    return null;
  }

  const isCritical = currentCredits === 0;
  const severity = isCritical ? 'error' : 'warning';

  if (variant === 'card') {
    return (
      <Card className={`mb-4 ${className}`} sx={{ border: '1px solid', borderColor: severity === 'error' ? 'error.main' : 'warning.main' }}>
        <CardContent>
          <Box display="flex" alignItems="center" gap={2}>
            <WarningIcon color={severity} sx={{ fontSize: 28 }} />
            <Box flex={1}>
              <Typography variant="h6" color={severity} gutterBottom>
                {isCritical ? 'No Credits Remaining' : 'Low Credits Alert'}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                You have {currentCredits} credits remaining. Your threshold is set to {threshold} credits.
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {isCritical 
                  ? 'You need to top up your credits to continue using the service.'
                  : 'Consider topping up your credits to avoid service interruption.'
                }
              </Typography>
            </Box>
            <Link href="/topup" passHref>
              <Button 
                variant="contained" 
                color={severity}
                startIcon={<WalletIcon />}
                sx={{ minWidth: 140 }}
              >
                Top Up Credits
              </Button>
            </Link>
          </Box>
        </CardContent>
      </Card>
    );
  }

  // Banner variant (default)
  return (
    <Alert 
      severity={severity} 
      className={`mb-4 ${className}`}
      action={
        <Link href="/topup" passHref>
          <Button 
            color="inherit" 
            size="small"
            startIcon={<WalletIcon />}
            sx={{ minWidth: 120 }}
          >
            Top Up Credits
          </Button>
        </Link>
      }
    >
      <AlertTitle>
        {isCritical ? 'No Credits Remaining' : 'Low Credits Alert'}
      </AlertTitle>
      You have {currentCredits} credits remaining. Your threshold is set to {threshold} credits.
      {isCritical 
        ? ' You need to top up your credits to continue using the service.'
        : ' Consider topping up your credits to avoid service interruption.'
      }
    </Alert>
  );
} 