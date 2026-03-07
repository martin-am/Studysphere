-- Fix RLS for post_votes to allow anonymous users

-- Drop the restrictive policies that only allowed authenticated users
DROP POLICY IF EXISTS "Users can delete own votes" ON public.post_votes;
DROP POLICY IF EXISTS "Users can insert own votes" ON public.post_votes;
DROP POLICY IF EXISTS "Users can update own votes" ON public.post_votes;
DROP POLICY IF EXISTS "Users can view own votes" ON public.post_votes;

-- Ensure RLS is still enabled but open it to the public
ALTER TABLE public.post_votes ENABLE ROW LEVEL SECURITY;

-- Create replacing policies that allow both anonymous and authenticated users
CREATE POLICY "Enable read access for all users" 
ON public.post_votes FOR SELECT USING (true);

CREATE POLICY "Enable insert access for all users" 
ON public.post_votes FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update access for all users" 
ON public.post_votes FOR UPDATE USING (true);

CREATE POLICY "Enable delete access for all users" 
ON public.post_votes FOR DELETE USING (true);
