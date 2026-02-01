-- REVIEW_SYSTEM_MIGRATION.sql

-- 1. Modify check_ins table to support user linking and emails
ALTER TABLE check_ins 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS contact_email text,
ADD COLUMN IF NOT EXISTS review_email_sent boolean DEFAULT false;

-- 2. Create reviews table
CREATE TABLE IF NOT EXISTS reviews (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    floor_id text NOT NULL, -- keeping as text to match existing floor_id references logic if any, or just consistent ID usage
    building_id text NOT NULL,
    user_id uuid REFERENCES auth.users(id), -- Nullable for anonymous reviews if we decide to allow them, or if we just want to track them without auth link
    rating_outlets integer CHECK (rating_outlets BETWEEN 1 AND 5),
    rating_temperature integer CHECK (rating_temperature BETWEEN 1 AND 5),
    rating_bathroom integer CHECK (rating_bathroom BETWEEN 1 AND 5),
    rating_food integer CHECK (rating_food BETWEEN 1 AND 5),
    text text,
    created_at timestamptz DEFAULT now()
);

-- Index for faster lookup by floor
CREATE INDEX IF NOT EXISTS idx_reviews_floor_id ON reviews(floor_id);

-- 3. Create floor_comments table
CREATE TABLE IF NOT EXISTS floor_comments (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    floor_id text NOT NULL,
    user_id uuid REFERENCES auth.users(id), -- Nullable for anonymous comments
    text text NOT NULL,
    parent_id uuid REFERENCES floor_comments(id), -- For threading
    created_at timestamptz DEFAULT now()
);

-- Index for faster lookup by floor
CREATE INDEX IF NOT EXISTS idx_floor_comments_floor_id ON floor_comments(floor_id);

-- 4. Enable RLS
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE floor_comments ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies

-- Reviews: Everyone can read
CREATE POLICY "Reviews are viewable by everyone" 
ON reviews FOR SELECT 
USING (true);

-- Reviews: Insert - Authenticated users or Anonymous (we'll implement logic to verify they checked in if possible, but for now open)
-- Ideally we restrict this to people who have a valid check-in token, but for this first pass:
CREATE POLICY "Anyone can create reviews" 
ON reviews FOR INSERT 
WITH CHECK (true); 

-- Comments: Everyone can read
CREATE POLICY "Comments are viewable by everyone" 
ON floor_comments FOR SELECT 
USING (true);

-- Comments: Insert - Authenticated users or Anonymous
CREATE POLICY "Anyone can create comments" 
ON floor_comments FOR INSERT 
WITH CHECK (true);

-- Check-ins: Update policy to allow users to update their own email
-- Assuming existing policies might not cover this specific update pattern
CREATE POLICY "Users can update their check-in email"
ON check_ins FOR UPDATE
USING ( client_id = current_setting('request.header.x-client-id', true) OR auth.uid() = user_id )
WITH CHECK ( client_id = current_setting('request.header.x-client-id', true) OR auth.uid() = user_id );

