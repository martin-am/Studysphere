-- DEBUG MODE: TEST NOTIFICATIONS
-- 1. Send an IMMEDIATE test notification to everyone to prove the UI works
INSERT INTO public.notifications (user_id, content, is_read, created_at)
SELECT id, '🔔 System Test: Notifications are connected!', FALSE, NOW()
FROM auth.users;

-- 2. UPDATE TRIGGER: ALLOW SELF-NOTIFICATIONS (For Single-User Testing)
-- We remove the check that prevents you from seeing your own posts
CREATE OR REPLACE FUNCTION public.handle_new_post_notification()
RETURNS TRIGGER AS $$
DECLARE
  subscriber RECORD;
  spot_name_text TEXT;
BEGIN
  IF NEW.spot_id IS NULL THEN RETURN NEW; END IF;

  SELECT name INTO spot_name_text FROM public.spots WHERE spot_id = NEW.spot_id;
  IF spot_name_text IS NULL THEN spot_name_text := 'a spot you follow'; END IF;

  -- LOOP: REMOVED "AND user_id != NEW.user_id" so you can test it yourself!
  FOR subscriber IN 
    SELECT user_id FROM public.user_favorites 
    WHERE spot_id = NEW.spot_id 
  LOOP
    INSERT INTO public.notifications (user_id, content, related_post_id)
    VALUES (
      subscriber.user_id,
      'New post in ' || spot_name_text || ' (Self-Test)!',
      NEW.id
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 

-- 3. BACKFILL AGAIN (Including Self-Posts this time)
INSERT INTO public.notifications (user_id, content, related_post_id, created_at)
SELECT 
  uf.user_id,
  'New post in ' || COALESCE(s.name, 'a spot you follow') || ' (Backfill)!',
  fp.id,
  NOW()
FROM public.feed_posts fp
JOIN public.spots s ON fp.spot_id = s.spot_id
JOIN public.user_favorites uf ON uf.spot_id = fp.spot_id
WHERE fp.spot_id IS NOT NULL
  -- REMOVED self-check here too for the backfill
  AND NOT EXISTS (
    SELECT 1 FROM public.notifications n 
    WHERE n.related_post_id = fp.id AND n.user_id = uf.user_id
  );
