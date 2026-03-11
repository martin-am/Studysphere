-- Add images column to feed_posts if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'feed_posts' 
    AND column_name = 'images'
  ) THEN
    ALTER TABLE public.feed_posts ADD COLUMN images TEXT[];
  END IF;
END $$;
