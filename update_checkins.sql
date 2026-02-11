-- Add room_id to check_ins table (nullable for general spot check-ins)
ALTER TABLE public.check_ins 
ADD COLUMN IF NOT EXISTS room_id BIGINT REFERENCES public.rooms(room_id);

-- If you are using 'spot_checkins' for busyness heatmaps and 'check_ins' for user history,
-- consider syncing them or determining which one drives the UI.
-- Based on user request, we are modifying 'check_ins'.

-- Optional: Index for performance
CREATE INDEX IF NOT EXISTS idx_check_ins_room_id ON public.check_ins(room_id);

