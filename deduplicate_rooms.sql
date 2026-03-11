
-- Identify and delete duplicates based on spot_id, floor_level, and name
-- Keep the row with the MINimum room_id (the first one created)

DELETE FROM public.rooms a USING public.rooms b
WHERE a.room_id > b.room_id
  AND a.spot_id = b.spot_id
  AND a.floor_level = b.floor_level
  AND LOWER(TRIM(a.name)) = LOWER(TRIM(b.name));
