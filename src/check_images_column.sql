DO $$ 
DECLARE
  col_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'feed_posts' 
    AND column_name = 'images'
  ) INTO col_exists;

  IF NOT col_exists THEN
    RAISE NOTICE 'Column images does NOT exist in feed_posts.';
  ELSE
    RAISE NOTICE 'Column images DOES exist in feed_posts.';
  END IF;
END $$;
