-- Migration Script: Insert local floorSpotsData into rooms table

-- 0. Ensure Schema Exists
ALTER TABLE public.rooms 
ADD COLUMN IF NOT EXISTS floor_code TEXT,
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS image_url TEXT,
ADD COLUMN IF NOT EXISTS tags TEXT[],
ADD COLUMN IF NOT EXISTS amenities TEXT[],
ADD COLUMN IF NOT EXISTS avg_rating NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS review_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS noise_level TEXT DEFAULT 'moderate'; -- Added to fix constraint issue if missing

-- 1. Homer Babbidge Floor 1 (Building ID 1, Floor 1)
INSERT INTO public.rooms (spot_id, floor_code, name, description, image_url, tags, amenities, avg_rating, review_count, current_status, noise_level)
VALUES 
(1, '1', 'North Reading Room', 
 'A spacious area with large tables and plenty of natural light. Great for group work.', 
 'https://lib.uconn.edu/wp-content/uploads/2018/01/HBL-North-Reading-Room.jpg', 
 ARRAY['Group Work', 'Natural Light', 'Large Tables'], 
 ARRAY['outlets', 'whiteboards', 'wifi'], 
 4.2, 45, 'Free', 'moderate'),

(1, '1', 'Bookworm Cafe Area', 
 'Casual seating near the cafe. Has some noise but good vibes and coffee nearby.', 
 'https://dining.uconn.edu/wp-content/uploads/sites/49/2016/09/Bookworm-Cafe-1.jpg', 
 ARRAY['Social', 'Coffee', 'Casual'], 
 ARRAY['food', 'wifi', 'social_atmosphere'], 
 4.6, 89, 'Free', 'loud'),

(1, '1', 'Tech Help Commons', 
 'Near the ITS help desk. Computers available and tech support nearby.', 
 'https://uconntoday.uconn.edu/wp-content/uploads/2019/09/IMG_8884.jpg', 
 ARRAY['Computers', 'Support', 'Busy'], 
 ARRAY['computers', 'help_desk', 'printers'], 
 3.8, 22, 'Free', 'moderate');

-- 2. Homer Babbidge Floor 3 (Building ID 1, Floor 3)
INSERT INTO public.rooms (spot_id, floor_code, name, description, image_url, tags, amenities, avg_rating, review_count, current_status, noise_level)
VALUES 
(1, '3', 'Silent Study Wing', 
 'Strictly silent area with individual carrels. Perfect for deep focus.', 
 'https://lib.uconn.edu/wp-content/uploads/2014/12/hbl-silent.jpg', 
 ARRAY['Silent', 'Focus', 'Carrels'], 
 ARRAY['outlets', 'wifi'], 
 4.8, 112, 'Free', 'quiet'),

(1, '3', 'Book Stacks Seating', 
 'Hidden desks between the bookshelves. Very secluded.', 
 'https://live.staticflickr.com/3719/10842277636_609da02967_b.jpg', 
 ARRAY['Secluded', 'Hidden', 'Quiet'], 
 ARRAY['wifi', 'archives'], 
 4.1, 34, 'Free', 'quiet');

-- Note: Run this in the Supabase SQL Editor.
