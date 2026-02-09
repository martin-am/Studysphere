-- Enable Realtime for the feed_posts table
begin;
  -- Add the table to the publication
  -- existing publication 'supabase_realtime' should already exist from previous steps
  ALTER PUBLICATION supabase_realtime ADD TABLE public.feed_posts;
commit;
