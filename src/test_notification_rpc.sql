CREATE OR REPLACE FUNCTION send_test_notification()
RETURNS void AS $$
DECLARE
  current_user_id UUID;
BEGIN
  -- Get the current user's ID
  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Removed 'type' column as it does not exist in the table
  INSERT INTO public.notifications (user_id, content, related_post_id)
  VALUES (
    current_user_id,
    '🔔 Test Notification from System!',
    NULL
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
