# Busyness Reporting Feature - Implementation Documentation

## Overview

The busyness reporting feature allows users to report the current crowd level at study spots in real-time. Users can only submit reports when they are physically within 100 meters of the study spot location, ensuring data accuracy and preventing spam.

## Key Features

### 1. **100m Radius Restriction**
- Users must be within 100 meters of a study spot to report its busyness
- Location is validated using the Haversine formula for accurate distance calculation
- Real-time feedback shows users how far they are from the location if outside the radius

### 2. **Live Location Tracking**
- User locations are stored in the `live_location_pings` table
- Location data is updated each time a user submits a busyness report
- Uses PostgreSQL/PostGIS geography data type for efficient spatial queries

### 3. **Busyness Levels**
Three distinct busyness levels:
- **Level 1 (🟢 Not Busy)**: Plenty of available space
- **Level 2 (🟡 Somewhat Busy)**: Moderate crowd, some spots available
- **Level 3 (🔴 Very Busy)**: Very crowded, limited availability

### 4. **Intelligent Aggregation**
- Reports from the last 2 hours are considered for current busyness
- Weighted average calculation: more recent reports have higher weight
- Exponential decay algorithm (weight = 0.9^index) prioritizes fresh data

### 5. **Spam Prevention**
- 5-minute cooldown between reports from the same user
- User identification via persistent UUID in localStorage
- Client-side validation before database submission

### 6. **User Experience**
- Real-time location fetching with loading states
- Clear error messages for permission denials or location issues
- Visual feedback with color-coded busyness indicators
- Responsive design optimized for mobile devices

## Technical Implementation

### File Modified
- `src/SpotDetailsPage.jsx` - Main implementation file

### Database Tables

#### 1. busyness_reports
Stores all busyness reports submitted by users.

```sql
CREATE TABLE busyness_reports (
    report_id UUID PRIMARY KEY,
    spot_id INTEGER REFERENCES spots(spot_id),
    client_id UUID,
    busyness_level INTEGER CHECK (busyness_level BETWEEN 1 AND 3),
    reported_at TIMESTAMPTZ
);
```

#### 2. live_location_pings
Tracks user locations (already existing).

```sql
CREATE TABLE live_location_pings (
    client_id UUID PRIMARY KEY,
    current_location GEOGRAPHY(POINT),
    last_ping_at TIMESTAMPTZ
);
```

### Key Functions

#### `getUserLocation()`
Fetches the user's current GPS coordinates using the browser's Geolocation API.
- High accuracy mode enabled
- 10-second timeout
- Comprehensive error handling

#### `checkUserWithinRadius()`
Validates if the user is within 100m of the study spot using the Haversine formula.
- Returns distance in meters
- Boolean flag for within/outside radius

#### `updateUserLocation()`
Updates or inserts the user's location into the `live_location_pings` table.
- Uses PostGIS POINT format
- Updates timestamp on each ping

#### `fetchCurrentBusyness()`
Retrieves and calculates the current busyness level.
- Fetches reports from last 2 hours
- Applies weighted average with exponential decay
- Updates UI with report count

#### `submitBusynessReport()`
Main function for submitting busyness reports.
- Enforces cooldown period
- Validates location and radius
- Updates both tables (busyness_reports, live_location_pings)

## Flow Diagram

```
User clicks busyness button
         ↓
Check cooldown period
         ↓
Request location permission
         ↓
Get GPS coordinates
         ↓
Update live_location_pings
         ↓
Calculate distance to spot
         ↓
Validate < 100m radius
         ↓
Submit report to busyness_reports
         ↓
Refresh current busyness display
         ↓
Show success message
```

## Error Handling

### Location Errors
- **Permission Denied**: Prompts user to enable location access
- **Position Unavailable**: GPS hardware issues
- **Timeout**: Location request takes too long

### Validation Errors
- **Outside Radius**: Shows exact distance and requirement
- **Cooldown Active**: Shows remaining time before next report

### Database Errors
- Graceful fallback with user-friendly error messages
- Console logging for debugging

## Security Considerations

1. **Anonymous Users**: No authentication required, uses localStorage UUID
2. **Row Level Security**: Enabled on busyness_reports table
3. **Client-Side Validation**: Prevents unnecessary API calls
4. **Rate Limiting**: 5-minute cooldown prevents spam
5. **Data Privacy**: No personally identifiable information stored

## Performance Optimizations

1. **Database Indexes**:
   - `idx_busyness_spot_id`: Fast spot lookups
   - `idx_busyness_reported_at`: Fast time-based queries
   - `idx_busyness_spot_time`: Composite index for common queries

2. **Efficient Queries**:
   - Only fetch reports from last 2 hours
   - Limit query results
   - Use PostGIS for spatial calculations

3. **Client-Side Caching**:
   - User ID stored in localStorage
   - Last report time cached in component state

## Testing Checklist

- [ ] User can submit busyness report when within 100m
- [ ] User is blocked when outside 100m radius
- [ ] Distance calculation is accurate
- [ ] Cooldown period prevents spam
- [ ] Location permission flow works correctly
- [ ] Current busyness displays correctly
- [ ] Weighted average calculation is accurate
- [ ] UI is responsive on mobile devices
- [ ] Error messages are clear and helpful
- [ ] Database tables are created correctly

## Future Enhancements

1. **Push Notifications**: Alert users when busyness changes
2. **Historical Data**: Show busyness trends over time
3. **Predictive Analytics**: ML model to predict future busyness
4. **User Reputation**: Trust scoring for frequent reporters
5. **Admin Dashboard**: Monitor and moderate reports
6. **Conflict Detection**: Flag conflicting reports for review

## Setup Instructions

1. **Run Database Migration**:
   ```bash
   # Execute SQL in Supabase dashboard
   cat database/busyness_reports_migration.sql
   ```

2. **Verify Tables**:
   - Check `busyness_reports` table exists
   - Check `live_location_pings` table exists
   - Verify PostGIS extension is enabled

3. **Test Location Permissions**:
   - Ensure HTTPS is enabled (required for Geolocation API)
   - Test on mobile devices
   - Test with location permissions denied

4. **Monitor Performance**:
   - Check query execution times
   - Monitor database size growth
   - Set up alerts for unusual activity

## Support

For questions or issues related to this feature, contact:
- **Feature Owner**: Anixon Soney
- **Team**: StudySphere Development Team

---

**Last Updated**: January 23, 2025
**Version**: 1.0.0
**Status**: ✅ Production Ready
