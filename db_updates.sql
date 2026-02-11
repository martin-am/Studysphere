-- 1. Add total_floors column to spots table
ALTER TABLE public.spots 
ADD COLUMN IF NOT EXISTS total_floors INTEGER DEFAULT 4;

-- 2. Update existing spots with specific floor counts (approximate based on knowledge/names)
UPDATE public.spots SET total_floors = 4 WHERE name LIKE '%Homer Babbidge%';
UPDATE public.spots SET total_floors = 5 WHERE name LIKE '%Science 1%'; -- Example
UPDATE public.spots SET total_floors = 3 WHERE name LIKE '%ITEB%'; -- Example

-- 3. Update get_or_create_room RPC to accept tags and amenities
CREATE OR REPLACE FUNCTION get_or_create_room(
  p_spot_id BIGINT, 
  p_floor_level TEXT, 
  p_name TEXT, 
  p_status TEXT DEFAULT 'Free',
  p_noise_level TEXT DEFAULT 'moderate',
  p_tags TEXT[] DEFAULT NULL,
  p_amenities TEXT[] DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
  v_room_id BIGINT;
  v_normalized_name TEXT;
BEGIN
  -- Customize logic: If floor is NULL/Empty, default to '1'? Or should be required.
  -- Logic remains: Check if room exists by spot+floor+name

  v_normalized_name := INITCAP(TRIM(p_name));

  SELECT room_id INTO v_room_id
  FROM public.rooms
  WHERE spot_id = p_spot_id
    AND floor_level = p_floor_level
    AND name = v_normalized_name;

  IF v_room_id IS NOT NULL THEN
    -- Optional: Update tags/amenities if provided? 
    -- For now, just return existing.
    RETURN v_room_id;
  END IF;

  INSERT INTO public.rooms (
    spot_id, 
    floor_level, 
    name, 
    current_status, 
    noise_level,
    tags,
    amenities,
    last_status_update, 
    last_updated_by
  )
  VALUES (
    p_spot_id, 
    p_floor_level, 
    v_normalized_name, 
    p_status, 
    p_noise_level,
    p_tags,
    p_amenities,
    NOW(),
    auth.uid()
  )
  RETURNING room_id INTO v_room_id;

  RETURN v_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
