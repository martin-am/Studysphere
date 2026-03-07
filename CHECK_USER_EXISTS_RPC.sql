-- RPC to safely check if a user exists by email
-- This function runs with SECURITY DEFINER to bypass RLS and access auth.users

CREATE OR REPLACE FUNCTION public.check_user_exists(lookup_email TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM auth.users
    WHERE email = lookup_email
  );
END;
$$;
