# Busyness Indicator Database Schema

## Required Supabase Setup

### 1. Create `spot_checkins` Table

Run this SQL in your Supabase SQL Editor:

```sql
-- Create the spot_checkins table
CREATE TABLE spot_checkins (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  spot_id BIGINT NOT NULL REFERENCES spots(spot_id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  busyness_level INTEGER NOT NULL CHECK (busyness_level >= 1 AND busyness_level <= 5),
  timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add index for efficient queries
CREATE INDEX idx_spot_checkins_spot_timestamp ON spot_checkins(spot_id, timestamp DESC);
CREATE INDEX idx_spot_checkins_user_timestamp ON spot_checkins(user_id, timestamp DESC);
CREATE INDEX idx_spot_checkins_timestamp ON spot_checkins(timestamp DESC);


-- Enable Row Level Security
ALTER TABLE spot_checkins ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read check-ins
CREATE POLICY "Check-ins are viewable by everyone"
  ON spot_checkins FOR SELECT
  USING (true);

-- Policy: Authenticated users can insert check-ins
CREATE POLICY "Users can create check-ins"
  ON spot_checkins FOR INSERT
  WITH CHECK (true);
```

### 2. Create RPC Function for Active Check-ins

This function returns only check-ins from the last 20 minutes:

```sql
-- Get active check-ins for a specific spot
CREATE OR REPLACE FUNCTION get_active_checkins(p_spot_id INTEGER)
RETURNS TABLE (
  id UUID,
  spot_id INTEGER,
  user_id UUID,
  busyness_level INTEGER,
  timestamp TIMESTAMPTZ,
  comment TEXT,
  minutes_remaining NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id,
    c.spot_id,
    c.user_id,
    c.busyness_level,
    c.timestamp,
    c.comment,
    GREATEST(0, 20 - EXTRACT(EPOCH FROM (NOW() - c.timestamp)) / 60)::NUMERIC(5,1) as minutes_remaining
  FROM spot_checkins c
  WHERE c.spot_id = p_spot_id
    AND c.timestamp > NOW() - INTERVAL '20 minutes'
  ORDER BY c.timestamp DESC;
END;
$$ LANGUAGE plpgsql;
```

### 3. Create RPC Function for All Spots Busyness

This function returns aggregate busyness for all spots:

```sql
-- Get busyness levels for all spots
CREATE OR REPLACE FUNCTION get_all_spots_busyness()
RETURNS TABLE (
  spot_id INTEGER,
  avg_busyness NUMERIC,
  active_checkin_count BIGINT,
  last_updated TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.spot_id,
    ROUND(AVG(c.busyness_level)::NUMERIC, 1) as avg_busyness,
    COUNT(*)::BIGINT as active_checkin_count,
    MAX(c.timestamp) as last_updated
  FROM spot_checkins c
  WHERE c.timestamp > NOW() - INTERVAL '20 minutes'
  GROUP BY c.spot_id;
END;
$$ LANGUAGE plpgsql;
```

### 4. Create Automatic Cleanup Function (Optional)

To prevent the table from growing indefinitely, create a function to delete old check-ins:

```sql
-- Function to clean up old check-ins
CREATE OR REPLACE FUNCTION cleanup_old_checkins()
RETURNS void AS $$
BEGIN
  DELETE FROM spot_checkins
  WHERE timestamp < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql;

-- Schedule it to run daily (requires pg_cron extension)
-- Run this if you have pg_cron enabled:
-- SELECT cron.schedule('cleanup-old-checkins', '0 2 * * *', 'SELECT cleanup_old_checkins()');
```

## Data Model

### Check-in Object
```javascript
{
  id: "uuid",
  spot_id: 1,
  user_id: "uuid" | null,
  busyness_level: 1-5,
  timestamp: "2024-01-15T10:30:00Z",
  comment: "Quiet today" | null,
  minutes_remaining: 15.5
}
```

### Busyness Summary Object
```javascript
{
  spot_id: 1,
  avg_busyness: 3.5,
  active_checkin_count: 4,
  last_updated: "2024-01-15T10:35:00Z"
}
```

## API Endpoints (Frontend Usage)

### Get Active Check-ins for a Spot
```javascript
const { data, error } = await supabase
  .rpc('get_active_checkins', { p_spot_id: spotId });
```

### Get All Spots Busyness
```javascript
const { data, error } = await supabase
  .rpc('get_all_spots_busyness');
```

### Submit a Check-in
```javascript
const { data, error } = await supabase
  .from('spot_checkins')
  .insert({
    spot_id: spotId,
    user_id: userId, // or null for anonymous
    busyness_level: level,
    comment: comment
  })
  .select();
```

### Get User's Recent Check-in
```javascript
const { data, error } = await supabase
  .from('spot_checkins')
  .select('*')
  .eq('spot_id', spotId)
  .eq('user_id', userId)
  .gte('timestamp', new Date(Date.now() - 20 * 60 * 1000).toISOString())
  .order('timestamp', { ascending: false })
  .limit(1)
  .single();
```

## Testing the Setup

After running the SQL commands above, test with:

```sql
-- Insert a test check-in
INSERT INTO spot_checkins (spot_id, busyness_level, comment)
VALUES (1, 3, 'Test check-in');

-- Verify it appears in active check-ins
SELECT * FROM get_active_checkins(1);

-- Verify it appears in all spots busyness
SELECT * FROM get_all_spots_busyness();
```
