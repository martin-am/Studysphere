CREATE OR REPLACE FUNCTION get_or_create_room(
  p_spot_id BIGINT, 
  p_floor_code TEXT, 
  p_name TEXT, 
  p_status TEXT DEFAULT 'Free'
)
RETURNS BIGINT AS $$
DECLARE
  v_room_id BIGINT;
  v_normalized_name TEXT;
BEGIN
  -- 1. Normalize Name to Title Case (Simple Postgres approach)
  -- Initcap handles "basement level" -> "Basement Level"
  -- However, it might mess up "Room 101" -> "Room 101" (which is fine)
  -- It might mess up "iOS" -> "Ios".
  -- The user asked: "fix case so if they for instance type basement level it becomes Basement Level, but numbers stay the same"
  -- Initcap works well for this.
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
  INSERT INTO public.rooms (spot_id, floor_code, name, current_status, last_status_update, last_updated_by)
  VALUES (
    p_spot_id, 
    p_floor_code, 
    v_normalized_name, 
    p_status, 
    NOW(),
    auth.uid() -- Might be null, which is allowed by schema
  )
  RETURNING room_id INTO v_room_id;

  RETURN v_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
