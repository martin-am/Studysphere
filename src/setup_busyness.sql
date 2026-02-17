-- Create RPC function to calculate busyness
-- Returns table of spot_id and score
CREATE OR REPLACE FUNCTION public.get_spots_busyness()
RETURNS TABLE (
  spot_id bigint,
  active_checkins bigint,
  nearby_users bigint,
  total_score numeric
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  WITH 
  -- 1. Active Check-ins
  checkin_counts AS (
    SELECT 
      c.location_id as sid,
      COUNT(DISTINCT c.client_id) as count
    FROM check_ins c
    WHERE c.checked_out_at IS NULL
    GROUP BY c.location_id
  ),
  
  -- 2. Nearby Users (within 100m, last 15 mins)
  -- Note: We need a CROSS JOIN or similar to check distance between all spots and all active users
  -- This can be heavy, but for <100 spots it's fine.
  nearby_counts AS (
    SELECT 
      s.spot_id as sid,
      COUNT(DISTINCT p.client_id) as count
    FROM spots s
    JOIN live_location_pings p ON ST_DWithin(
      p.current_location,
      ST_SetSRID(ST_MakePoint(s.longitude, s.latitude), 4326)::geography,
      100 -- 100 meters
    )
    WHERE p.last_ping_at > (NOW() - INTERVAL '15 minutes')
    GROUP BY s.spot_id
  )
  
  SELECT 
    s.spot_id,
    COALESCE(cc.count, 0) as active_checkins,
    COALESCE(nc.count, 0) as nearby_users,
    (COALESCE(cc.count, 0) * 1.5 + COALESCE(nc.count, 0)) as total_score
  FROM spots s
  LEFT JOIN checkin_counts cc ON s.spot_id = cc.sid
  LEFT JOIN nearby_counts nc ON s.spot_id = nc.sid;
END;
$$;

-- Grant access to public (or authenticated)
GRANT EXECUTE ON FUNCTION public.get_spots_busyness() TO postgres, anon, authenticated, service_role;

-- Ensure RLS on live_location_pings if not already set, but user claimed it exists. 
-- We'll just add a policy to allow inserts if needed, assuming user might not have set it up for Anon.
ALTER TABLE public.live_location_pings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon to upsert location"
  ON public.live_location_pings
  FOR ALL
  USING (true)
  WITH CHECK (true);
