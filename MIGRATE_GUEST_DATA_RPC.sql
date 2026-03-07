-- RPC to migrate anonymous guest data to a permanent authenticated user account
-- This function runs with SECURITY DEFINER to bypass RLS and access multiple tables
-- safely during the auth transition.

CREATE OR REPLACE FUNCTION public.migrate_guest_data(old_client_id UUID, new_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- 1. Migrate Feed Posts
  BEGIN
    UPDATE public.feed_posts
    SET user_id = new_user_id,
        client_id = new_user_id
    WHERE client_id = old_client_id;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Failed feed_posts: %', SQLERRM; END;

  -- 2. Migrate Post Votes
  BEGIN
    DELETE FROM public.post_votes pv1
    WHERE client_id = old_client_id
      AND EXISTS (
        SELECT 1 FROM public.post_votes pv2
        WHERE pv2.post_id = pv1.post_id
          AND pv2.client_id = new_user_id
      );

    UPDATE public.post_votes
    SET client_id = new_user_id
    WHERE client_id = old_client_id;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Failed post_votes: %', SQLERRM; END;

  -- 3. Migrate Post Comments
  BEGIN
    UPDATE public.post_comments
    SET user_id = new_user_id
    WHERE user_id = old_client_id;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Failed post_comments: %', SQLERRM; END;

  -- 4. Migrate Check-ins
  BEGIN
    UPDATE public.check_ins
    SET checked_out_at = NOW()
    WHERE client_id = old_client_id AND checked_out_at IS NULL;

    UPDATE public.check_ins
    SET client_id = new_user_id
    WHERE client_id = old_client_id;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Failed check_ins: %', SQLERRM; END;

  -- 5. Migrate Live Location Pings
  BEGIN
    DELETE FROM public.live_location_pings
    WHERE client_id = old_client_id;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Failed live_location_pings: %', SQLERRM; END;

  -- 6. Migrate Post Reports
  BEGIN
    DELETE FROM public.post_reports pr1
    WHERE reporter_id = old_client_id
      AND EXISTS (
        SELECT 1 FROM public.post_reports pr2
        WHERE pr2.post_id = pr1.post_id
          AND pr2.reporter_id = new_user_id
      );

    UPDATE public.post_reports
    SET reporter_id = new_user_id
    WHERE reporter_id = old_client_id;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Failed post_reports: %', SQLERRM; END;

END;
$$;
