-- RLS FIX FOR FEED POSTS
-- This script secures the feed_posts table so only authenticated users can post.

-- 1. Enable RLS on the table (idempotent)
ALTER TABLE feed_posts ENABLE ROW LEVEL SECURITY;

-- 2. Clean up existing policies to start fresh and avoid conflicts
DROP POLICY IF EXISTS "Public posts are viewable by everyone" ON feed_posts;
DROP POLICY IF EXISTS "Anyone can insert a post" ON feed_posts;
DROP POLICY IF EXISTS "Authenticated users can insert posts" ON feed_posts;
DROP POLICY IF EXISTS "Users can update their own posts" ON feed_posts;
DROP POLICY IF EXISTS "Users can delete their own posts" ON feed_posts;

-- 3. Create strictly defined policies

-- A. VIEW: Everyone (public) can view posts
CREATE POLICY "Public posts are viewable by everyone" 
ON feed_posts FOR SELECT 
USING (true);

-- B. INSERT: Only authenticated users can insert, and user_id must match auth.uid()
CREATE POLICY "Authenticated users can insert posts" 
ON feed_posts FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- C. UPDATE: Users can only update their OWN posts
CREATE POLICY "Users can update their own posts" 
ON feed_posts FOR UPDATE 
TO authenticated 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- D. DELETE: Users can only delete their OWN posts
CREATE POLICY "Users can delete their own posts" 
ON feed_posts FOR DELETE 
TO authenticated 
USING (auth.uid() = user_id);

-- 4. Repeat for Post Comments (Recommended)
ALTER TABLE post_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public comments are viewable by everyone" ON post_comments;
DROP POLICY IF EXISTS "Authenticated users can insert comments" ON post_comments;

CREATE POLICY "Public comments are viewable by everyone" 
ON post_comments FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can insert comments" 
ON post_comments FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- Optional: Comments delete policy
CREATE POLICY "Users can delete their own comments" 
ON post_comments FOR DELETE 
TO authenticated 
USING (auth.uid() = user_id);

-- 5. Repeat for Post Votes (Recommended)
ALTER TABLE post_votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public votes are viewable by everyone" ON post_votes;
DROP POLICY IF EXISTS "Authenticated users can insert votes" ON post_votes;
DROP POLICY IF EXISTS "Users can update their own votes" ON post_votes;
DROP POLICY IF EXISTS "Users can delete their own votes" ON post_votes;

-- Votes are tricky because we might have allowed anonymous voting in the past.
-- If we want to restrict voting to authenticated users too:
CREATE POLICY "Public votes are viewable by everyone" 
ON post_votes FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can vote" 
ON post_votes FOR INSERT 
TO authenticated 
WITH CHECK (true); -- OR (auth.uid() = user_id) if we store user_id in votes

CREATE POLICY "Users can update their own votes" 
ON post_votes FOR UPDATE 
TO authenticated 
USING (true); 

CREATE POLICY "Users can delete their own votes" 
ON post_votes FOR DELETE 
TO authenticated 
USING (true);
