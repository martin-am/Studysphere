-- FIX RLS POLICY FOR GROUP MEMBERS
-- This script fixes the row-level security policy that prevents authenticated users from joining groups

-- 1. Ensure RLS is enabled on group_members
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;

-- 2. Drop existing restrictive policies if any
DROP POLICY IF EXISTS "Users can view group members" ON group_members;
DROP POLICY IF EXISTS "Authenticated users can insert group_members" ON group_members;
DROP POLICY IF EXISTS "Users can update their own memberships" ON group_members;
DROP POLICY IF EXISTS "Users can delete their own memberships" ON group_members;
DROP POLICY IF EXISTS "Creators can manage memberships" ON group_members;

-- 3. Create strictly defined policies

-- VIEW: Everyone can view group members (or restrict to authenticated)
CREATE POLICY "Users can view group members" 
ON group_members FOR SELECT 
USING (true);

-- INSERT: Authenticated users can insert themselves into groups
CREATE POLICY "Authenticated users can insert group_members" 
ON group_members FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- UPDATE: Users can update their own memberships
CREATE POLICY "Users can update their own memberships" 
ON group_members FOR UPDATE 
TO authenticated 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- DELETE: Users can delete their own memberships (leave group)
CREATE POLICY "Users can delete their own memberships" 
ON group_members FOR DELETE 
TO authenticated 
USING (auth.uid() = user_id);

-- Note: Group creators' management policies (update/delete others) might require additional policies, e.g.:
-- CREATE POLICY "Creators can manage all memberships" 
-- ON group_members FOR ALL 
-- TO authenticated 
-- USING (EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = group_members.group_id AND gm.user_id = auth.uid() AND gm.role = 'creator'));
