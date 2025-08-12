# Audit Logs Implementation

## Overview
A comprehensive audit logging system has been implemented to track user actions and system events with detailed metadata. The system includes a clean, user-friendly UI with advanced filtering, search, and pagination capabilities.

## Features Implemented

### 1. Audit Logs Page (`/audit-logs`)
- **Access**: Admin only (requires `user:delete` permission)
- **URL**: `/audit-logs`
- **Features**:
  - Responsive table with sortable columns
  - Advanced filtering (user, action type, date range)
  - Global search functionality
  - Pagination (5, 10, 25, 50 items per page)
  - Detailed view modal for each log entry
  - Color-coded action chips for easy identification

### 2. API Endpoints

#### `GET /api/audit-logs`
- **Purpose**: Fetch audit logs with filtering and pagination
- **Parameters**:
  - `page`: Page number (default: 1)
  - `limit`: Items per page (default: 10)
  - `search`: Global search term
  - `userId`: Filter by specific user
  - `action`: Filter by action type
  - `startDate`: Filter from date
  - `endDate`: Filter to date
- **Response**: `{ logs, total, page, limit, totalPages }`

#### `POST /api/audit-logs`
- **Purpose**: Create new audit log entries
- **Body**: `{ action, details, userId? }`
- **Details**: JSON string containing structured metadata

#### `GET /api/audit-logs/actions`
- **Purpose**: Get list of all available action types for filtering
- **Response**: Array of action strings

### 3. Tracked Events

The system automatically logs the following events:

#### Low Credits Notifications
- **Action**: "Low credits notification sent"
- **Details**: `{ current_credits, threshold, scans_left, notification_id }`
- **Triggered**: When user credits fall below threshold

#### Notification Interactions
- **Action**: "Notification marked as read"
- **Details**: `{ notification_id, title }` or `{ action_type: "mark_all_read", notifications_count }`
- **Triggered**: When user marks notifications as read

#### Credit Operations
- **Action**: "Credits deducted"
- **Details**: `{ amount, reason, remaining_credits }`
- **Triggered**: When credits are deducted from user account

- **Action**: "Credits added"
- **Details**: `{ amount, reason, total_credits }`
- **Triggered**: When credits are added to user account

#### Top-up Operations
- **Action**: "Top-up completed"
- **Details**: `{ amount, payment_method, target_user_id }`
- **Triggered**: When manual top-up is completed

#### Configuration Changes
- **Action**: "Credit threshold updated"
- **Details**: `{ new_threshold }`
- **Triggered**: When user updates their low credits threshold

### 4. UI Components

#### Main Features
- **Search Bar**: Global search across user names, emails, actions, and details
- **User Filter**: Dropdown to filter by specific users
- **Action Filter**: Dropdown to filter by action types
- **Date Range**: Date pickers for start and end date filtering
- **Clear Filters**: Button to reset all filters
- **Pagination**: Navigate through large datasets
- **Detail Modal**: Click any log entry to view full details in a modal

#### Visual Design
- **Color-coded Actions**: Each action type has a specific color
  - Warning (orange): Low credits notifications
  - Info (blue): Notification interactions
  - Primary (blue): Notification clicks
  - Success (green): Credit additions, top-ups
  - Error (red): Credit deductions
  - Secondary (purple): Configuration changes
- **Responsive Layout**: Works on desktop and mobile devices
- **Material UI**: Consistent with the rest of the application

### 5. Database Schema

The audit logs are stored in the `AuditLog` table:

```prisma
model AuditLog {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  action    String
  details   String   // JSON string containing structured metadata
  createdAt DateTime @default(now())
  userId    String   @db.ObjectId
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

### 6. Integration Points

#### Automatic Logging
The following systems automatically create audit logs:

1. **Low Credits Notification System** (`lib/lowCreditsNotification.ts`)
   - Logs when low credits notifications are sent
   - Logs when credit thresholds are updated

2. **Notification System** (`app/api/notifications/`)
   - Logs when notifications are marked as read
   - Logs when all notifications are marked as read

3. **Credit Management** (`utils/creditManager.ts`)
   - Logs when credits are deducted
   - Logs when credits are added

4. **Top-up System** (`app/api/credits/topup/route.ts`)
   - Logs when manual top-ups are completed

### 7. Security & Permissions

- **Access Control**: Only users with `user:delete` permission can view audit logs
- **Data Privacy**: Audit logs are tied to specific users and actions
- **API Protection**: All endpoints require authentication and proper permissions

### 8. Performance Considerations

- **Pagination**: Large datasets are paginated to prevent performance issues
- **Indexing**: Database queries are optimized with proper indexing
- **Caching**: Filter data (users, actions) is cached to reduce API calls

### 9. Usage Examples

#### Viewing Audit Logs
1. Navigate to `/audit-logs` (admin only)
2. Use filters to narrow down results
3. Search for specific terms
4. Click on any log entry to view detailed information

#### Understanding Log Details
Each log entry contains structured JSON data that can be viewed in the detail modal:

```json
{
  "current_credits": 5,
  "threshold": 10,
  "scans_left": 5
}
```

### 10. Future Enhancements

Potential improvements for the audit logging system:

1. **Export Functionality**: Add ability to export audit logs to CSV/Excel
2. **Real-time Updates**: WebSocket integration for live updates
3. **Advanced Analytics**: Dashboard with audit log statistics
4. **Retention Policies**: Automatic cleanup of old audit logs
5. **Alert System**: Notify admins of suspicious activity patterns

## Technical Notes

- **Date Handling**: Uses `date-fns` for consistent date formatting
- **Type Safety**: Full TypeScript support with proper interfaces
- **Error Handling**: Comprehensive error handling and user feedback
- **Responsive Design**: Mobile-friendly interface using Material UI
- **Accessibility**: Proper ARIA labels and keyboard navigation support

## Testing

The audit logs system can be tested by:

1. Performing actions that trigger logging (top-ups, credit deductions, etc.)
2. Checking the audit logs page to verify entries are created
3. Testing filters and search functionality
4. Verifying permission restrictions work correctly

## Maintenance

- **Database**: Monitor audit log table size and implement retention policies
- **Performance**: Monitor query performance and add indexes as needed
- **Security**: Regularly review audit logs for suspicious activity
- **Updates**: Keep dependencies updated for security patches 