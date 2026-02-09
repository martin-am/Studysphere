-- FIX & SETUP NOTIFICATIONS
-- 1. Fix Schema Mismatch (notifications.related_post_id should be BIGINT to match feed_posts.id)
DO $$ 
BEGIN
  -- Check if column is UUID type, if so, drop and recreate as BIGINT
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'notifications' 
    AND column_name = 'related_post_id' 
    AND data_type = 'uuid'
  ) THEN
    ALTER TABLE public.notifications DROP COLUMN related_post_id;
    ALTER TABLE public.notifications ADD COLUMN related_post_id BIGINT;
  ELSIF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'notifications' 
    AND column_name = 'related_post_id'
  ) THEN
     ALTER TABLE public.notifications ADD COLUMN related_post_id BIGINT;
  END IF;
END $$;

-- 2. Create Notification Trigger Function
CREATE OR REPLACE FUNCTION public.handle_new_post_notification()
RETURNS TRIGGER AS $$
DECLARE
  subscriber RECORD;
  spot_name_text TEXT;
BEGIN
  -- Only proceed if the post is associated with a spot
  IF NEW.spot_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Get the spot name (Using spot_id as PK, handle safe lookup)
  SELECT name INTO spot_name_text FROM public.spots WHERE spot_id = NEW.spot_id;
  
  -- Fallback if spot not found
  IF spot_name_text IS NULL THEN
    spot_name_text := 'a spot you follow';
  END IF;

  -- Loop through all favorites for this spot
  -- Exclude the person who made the post
  FOR subscriber IN 
    SELECT user_id FROM public.user_favorites 
    WHERE spot_id = NEW.spot_id 
    AND user_id != NEW.user_id
  LOOP
    -- Insert notification
    INSERT INTO public.notifications (user_id, content, related_post_id)
    VALUES (
      subscriber.user_id,
      'New post in ' || spot_name_text || '!',
      NEW.id
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 

-- 3. Attach Trigger to feed_posts
DROP TRIGGER IF EXISTS on_post_created_notification ON public.feed_posts;
CREATE TRIGGER on_post_created_notification
  AFTER INSERT ON public.feed_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_post_notification();

-- 4. BACKFILL: Generate notifications for existing posts
-- Uses explicit type casting if needed, but schema fix above should handle it.
INSERT INTO public.notifications (user_id, content, related_post_id, created_at)
SELECT 
  uf.user_id,
  'New post in ' || COALESCE(s.name, 'a spot you follow') || '!',
  fp.id, -- matches BIGINT now
  NOW()
FROM public.feed_posts fp
JOIN public.spots s ON fp.spot_id = s.spot_id
JOIN public.user_favorites uf ON uf.spot_id = fp.spot_id
WHERE fp.spot_id IS NOT NULL
  AND uf.user_id != fp.user_id -- Don't notify self
  AND NOT EXISTS (
    SELECT 1 FROM public.notifications n 
    WHERE n.related_post_id = fp.id AND n.user_id = uf.user_id
  );

-- 5. HANDLE DELETIONS: Remove notifications if post is deleted
CREATE OR REPLACE FUNCTION public.handle_post_deleted_notification()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM public.notifications WHERE related_post_id = OLD.id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_post_deleted_notification ON public.feed_posts;
CREATE TRIGGER on_post_deleted_notification
  AFTER DELETE ON public.feed_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_post_deleted_notification();

-- 6. CLEANUP: Remove orphaned notifications immediately
DELETE FROM public.notifications 
WHERE related_post_id IS NOT NULL 
  AND related_post_id NOT IN (SELECT id FROM public.feed_posts);
