-- Enable Realtime for the notifications table
-- This is often key for 'postgres_changes' to actually fire
begin;
  -- Add the table to the publication if it exists
  drop publication if exists supabase_realtime;
  create publication supabase_realtime for table public.notifications;
commit;

-- Alternatively, simply alter the publication if it already exists (safer for existing projects)
-- But for this specific fix, we want to ensure it's there.
-- The standard way in Supabase projects usually involves the UI, but this SQL often works:
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
