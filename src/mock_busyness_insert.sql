-- Script to INSERT mock busyness data (Check-ins & Location Pings)
-- Uses deterministic UUIDs starting with 00000000-... for easy cleanup.

DO $$
DECLARE
  v_spot RECORD;
  v_i INTEGER;
  v_uuid UUID;
  v_lat FLOAT;
  v_lon FLOAT;
BEGIN
  -- 1. Loop through the first 10 spots
  FOR v_spot IN SELECT spot_id, latitude, longitude FROM spots ORDER BY spot_id LIMIT 10 LOOP
    
    -- A. Create 5 Active Check-ins per spot
    FOR v_i IN 1..5 LOOP
      -- Generate deterministic UUID: 00000000-0000-0000-0000-000000SS00CC (SS=SpotId, CC=CheckIn#)
      -- ensuring it's unique enough for this test
      v_uuid := ('00000000-0000-0000-0000-' || lpad(v_spot.spot_id::text, 6, '0') || lpad(v_i::text, 6, '0'))::uuid;
      
      -- Insert into check_ins
      -- Handle potential conflicts if run multiple times by doing nothing
      INSERT INTO check_ins (client_id, location_id, created_at, checked_out_at)
      VALUES (v_uuid::text, v_spot.spot_id, NOW(), NULL);
      -- Removed ON CONFLICT as client_id is not unique in check_ins
      
      -- Note: If check_ins PK is 'id' and client_id is not unique, we might insert duplicates.
      -- But client_id usually represents a user, so one active check-in per user is logical.
    END LOOP;

    -- B. Create 5 Nearby Pings per spot
    FOR v_i IN 1..5 LOOP
      -- Different UUID range for pings: 00000000-0000-0000-PING-000000SS00CC
      -- 'a0000000-0000-0000-0000-'...
      v_uuid := ('a0000000-0000-0000-0000-' || lpad(v_spot.spot_id::text, 6, '0') || lpad(v_i::text, 6, '0'))::uuid;
      
      -- Randomize location slightly (within ~50m)
      v_lat := v_spot.latitude + ((random() - 0.5) * 0.001);
      v_lon := v_spot.longitude + ((random() - 0.5) * 0.001);

      INSERT INTO live_location_pings (client_id, current_location, last_ping_at)
      VALUES (
        v_uuid,
        ST_SetSRID(ST_MakePoint(v_lon, v_lat), 4326)::geography,
        NOW()
      )
      ON CONFLICT (client_id) 
      DO UPDATE SET current_location = EXCLUDED.current_location, last_ping_at = EXCLUDED.last_ping_at;
    END LOOP;

  END LOOP;
END $$;
