-- Drop the old function signature to avoid ambiguity or errors
DROP FUNCTION IF EXISTS get_or_create_room(BIGINT, TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION get_or_create_room(
  p_spot_id BIGINT, 
  p_floor_code TEXT, 
  p_name TEXT, 
  p_status TEXT DEFAULT 'Free',
  p_noise_level TEXT DEFAULT 'moderate' -- Default fallback if needed, but UI should force it
)
RETURNS BIGINT AS $$
DECLARE
  v_room_id BIGINT;
  v_normalized_name TEXT;
BEGIN
  -- 1. Normalize Name to Title Case
  v_normalized_name := INITCAP(TRIM(p_name));

  -- 2. Check if room exists
  SELECT room_id INTO v_room_id
  FROM public.rooms
  WHERE spot_id = p_spot_id
    AND floor_code = p_floor_code
    AND name = v_normalized_name;

  -- 3. If exists, return it
  IF v_room_id IS NOT NULL THEN
    RETURN v_room_id;
  END IF;

  -- 4. If not, create it
  INSERT INTO public.rooms (
    spot_id, 
    floor_code, 
    name, 
    current_status, 
    noise_level, -- Required field
    last_status_update, 
    last_updated_by
  )
  VALUES (
    p_spot_id, 
    p_floor_code, 
    v_normalized_name, 
    p_status, 
    p_noise_level,
    NOW(),
    auth.uid()
  )
  RETURNING room_id INTO v_room_id;

  RETURN v_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
