-- Fix missing floor_code by copying detailed from floor_level
UPDATE public.rooms
SET floor_code = floor_level
WHERE floor_code IS NULL AND floor_level IS NOT NULL;
