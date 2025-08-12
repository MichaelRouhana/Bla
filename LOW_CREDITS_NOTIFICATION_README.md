# Low Credits Notification System

This document outlines the implementation of the low credits notification system for the GMC Compliance application.

## Overview

The low credits notification system automatically alerts users when their credits fall below a configurable threshold. The system includes:

- **In-app notifications** with persistent alerts
- **Email notifications** with call-to-action links
- **Audit logging** for all notification-related actions
- **Admin configuration** for threshold settings
- **Header notification badge** showing unread count

## Features Implemented

### 1. Database Schema Updates

#### New Fields Added:
- `User.lowCreditsThreshold` (Int, default: 5) - Configurable threshold per user
- `Notification.status` (String, default: "unread") - Read/unread status
- `Notification.type` (String) - Notification type (e.g., "low_credits")

#### New Tables:
- `AuditLog` - Tracks user actions related to notifications

### 2. Core Components

#### Low Credits Notification Service (`lib/lowCreditsNotification.ts`)
- `checkAndSendLowCreditsNotification()` - Main function to check and send notifications
- `sendLowCreditsNotification()` - Creates in-app and email notifications
- `updateUserLowCreditsThreshold()` - Updates user threshold with audit logging

#### Credit Management Utility (`utils/creditManager.ts`)
- `deductCredits()` - Handles credit deductions with automatic low credits checking
- `addCredits()` - Handles credit additions
- `getUserCredits()` - Retrieves user credit information

### 3. UI Components

#### LowCreditsAlert (`components/LowCreditsAlert.tsx`)
- Persistent alert component for dashboard, scans table, and top-up page
- Shows current credits and threshold information
- Includes call-to-action button to top-up page

#### NotificationBadge (`components/NotificationBadge.tsx`)
- Header notification badge with unread count
- Dropdown menu showing recent notifications
- Quick actions to mark notifications as read

#### NotificationsPage (`app/notifications/page.tsx`)
- Dedicated notifications page
- Shows all notifications with read/unread status
- Bulk actions to mark all as read
- Timestamp formatting and notification icons

### 4. API Routes

#### Notification Management:
- `GET /api/notifications` - Fetch user notifications
- `POST /api/notifications` - Create new notification
- `PATCH /api/notifications/[id]` - Mark notification as read
- `PATCH /api/notifications/mark-all-read` - Mark all as read

#### Audit Logging:
- `POST /api/audit-logs` - Create audit log entry
- `GET /api/audit-logs` - Fetch user audit logs

#### Low Credits Configuration:
- `PATCH /api/user/update-low-credits-threshold` - Update user threshold

### 5. Admin Configuration

#### Config Page Updates (`app/config/page.tsx`)
- New "Notification Settings" section
- Configurable default low credits threshold
- Admin-only access with proper permissions

## Usage

### For Developers

#### 1. Credit Deductions
Use the credit manager utility for all credit deductions:

```typescript
import { deductCredits } from '@/utils/creditManager';

// Deduct credits and automatically check for low credits
await deductCredits({
  userId: 'user-id',
  amount: 1,
  reason: 'SCAN',
  checkLowCredits: true // Default: true
});
```

#### 2. Adding Low Credits Alert to Pages
Import and use the LowCreditsAlert component:

```typescript
import LowCreditsAlert from '@/components/LowCreditsAlert';

// In your page component
<LowCreditsAlert variant="banner" showTopUpButton={true} />
```

#### 3. Adding Notification Badge to Header
Import and use the NotificationBadge component:

```typescript
import NotificationBadge from '@/components/NotificationBadge';

// In your header component
<NotificationBadge />
```

### For Administrators

#### 1. Configure Default Threshold
1. Navigate to `/config`
2. Expand "Notification Settings" section
3. Set the default threshold value
4. Click "Update Default"

#### 2. Monitor Audit Logs
- All notification actions are logged in the audit system
- Check audit logs for user interaction with notifications

## Email Integration

The system includes a placeholder for email notifications. To integrate with your email service:

1. Update the `sendLowCreditsEmail()` function in `lib/lowCreditsNotification.ts`
2. Replace the placeholder with your email service (SendGrid, AWS SES, etc.)
3. Configure email templates and delivery settings

Example integration:
```typescript
// Replace the placeholder with actual email service
await emailService.send({
  to: email,
  subject: "Low Credits Alert - Action Required",
  html: emailTemplate,
});
```

## Permissions

The following permissions are required for different features:

- `config:notification_settings` - Access to notification configuration
- `topup:send` - Ability to top up credits
- Standard user permissions for viewing notifications

## Audit Logging

The system automatically logs the following actions:

- `low_credits_notification_sent` - When a low credits notification is sent
- `low_credits_threshold_updated` - When a user's threshold is updated
- `notification_marked_read` - When a notification is marked as read
- `notification_clicked` - When a user clicks on a notification

## Configuration

### Environment Variables
- `NEXTAUTH_URL` - Used for email links to top-up page

### Default Settings
- Default low credits threshold: 5 credits
- Notification cooldown: 24 hours (prevents spam)
- Email template: Included in the codebase

## Testing

### Manual Testing
1. Set a user's credits below their threshold
2. Trigger a credit deduction using the credit manager
3. Verify that notifications are created and displayed
4. Test the notification badge and notifications page
5. Verify audit logs are created

### Automated Testing
Create test cases for:
- Credit deduction scenarios
- Notification creation and delivery
- Threshold updates
- Audit logging
- UI component rendering

## Troubleshooting

### Common Issues

1. **Notifications not appearing**
   - Check user permissions
   - Verify notification cooldown (24 hours)
   - Check browser console for errors

2. **Email not sending**
   - Verify email service integration
   - Check email service credentials
   - Review email template configuration

3. **Audit logs missing**
   - Check database connection
   - Verify audit log API routes
   - Review permission settings

### Debug Logging
The system includes comprehensive logging:
- Low credits check results
- Notification creation status
- Email delivery attempts
- Audit log creation

## Future Enhancements

1. **Advanced Email Templates**
   - HTML email templates with branding
   - Multiple language support
   - Customizable email content

2. **Notification Preferences**
   - User-configurable notification settings
   - Email frequency controls
   - Notification type preferences

3. **Analytics Dashboard**
   - Notification delivery statistics
   - User engagement metrics
   - Threshold effectiveness analysis

4. **Mobile Push Notifications**
   - Integration with mobile app
   - Push notification delivery
   - Mobile-specific notification handling

## Support

For technical support or questions about the low credits notification system, please refer to the development team or create an issue in the project repository. 