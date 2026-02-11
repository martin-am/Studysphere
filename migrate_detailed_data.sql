-- Migration Script: Migrate detailedSpotsData.js to rooms and reviews tables

-- 1. Ensure rooms table has necessary columns (based on provided schema, they should be there, but good to double check or add any missing that might be needed for the data map)
-- The provided schema already has description, image_url, amenities, etc.
-- We need to ensure we map 'amenities' from JS (string array) to text[] in SQL.

-- 2. Insert Data

-- Building 1: Homer Babbidge Library (Spot ID 1)

-- Room: Main Reading Room (hbl-1-1)
DO $$
DECLARE
    v_room_id bigint;
BEGIN
    -- Insert Room
    INSERT INTO public.rooms (spot_id, name, description, floor_level, capacity, current_status, has_wifi, has_outlets, noise_level, image_url, amenities, avg_rating, review_count)
    VALUES (
        1, 
        'Main Reading Room', 
        'Large, open reading area with natural lighting and comfortable seating.',
        '1', -- Floor Number
        120,
        'Free',
        true, -- wifiSpeed > 0
        true, -- outlets > 0
        'moderate', -- Map 1-5 to quiet/moderate/loud. 2 -> moderate? 1=silent, 5=loud.
        'https://lib.uconn.edu/wp-content/uploads/2014/12/hbl-reading-room.jpg',
        ARRAY['Power Outlets', 'Natural Light', 'Comfortable Seating', 'Printing Nearby'],
        4.5, -- aggregated from reviews if possible, or just seed it
        2
    ) RETURNING room_id INTO v_room_id;

    -- Insert Reviews for this room
    -- Note: Reviews table has floor_id and building_id as text, but NO room_id. 
    -- We can't link easily without adding room_id to reviews.
    -- OPTION: Alter reviews table to add room_id.
    
    -- Let's stick to the room insertion first.
END $$;

-- WAIT. The user has "floor_id" and "building_id" in reviews table.
-- If I want to verify "Detailed Spot View Functionality", I need to fetch reviews for the room.
-- The current ReviewForm.jsx uses: .from('reviews').insert([{ ... status, floorId, buildingId, spotId }])
-- It seems `reviews` table might need `room_id` to be useful for specific rooms.
-- I will add `room_id` column to `reviews` table in this script.

ALTER TABLE public.reviews 
ADD COLUMN IF NOT EXISTS room_id bigint REFERENCES public.rooms(room_id);

-- Now continue with data insertion

DO $$
DECLARE
    r_id bigint;
BEGIN
    -- HBL Floor 1: Main Reading Room
    INSERT INTO public.rooms (spot_id, name, description, floor_level, capacity, noise_level, image_url, amenities, avg_rating, review_count)
    VALUES (
        1, 'Main Reading Room', 'Large, open reading area with natural lighting and comfortable seating.', '1', 120, 'quiet', 
        'https://lib.uconn.edu/wp-content/uploads/2014/12/hbl-reading-room.jpg', 
        ARRAY['Power Outlets', 'Natural Light', 'Comfortable Seating', 'Printing Nearby'], 
        4.5, 2
    ) RETURNING room_id INTO r_id;

    INSERT INTO public.reviews (room_id, floor_id, building_id, text, rating_outlets, rating_food, rating_temperature, rating_bathroom)
    VALUES 
    (r_id, '1', '1', 'Perfect for long study sessions. Lots of natural light and plenty of outlets. Can get busy during finals week.', 5, 5, 5, 5), -- Mapped 5 stars to all categories for simplicity
    (r_id, '1', '1', 'Great atmosphere but can be hard to find a seat during peak hours. WiFi is excellent.', 4, 4, 4, 4);

    -- HBL Floor 1: Collaboration Commons
    INSERT INTO public.rooms (spot_id, name, description, floor_level, capacity, noise_level, image_url, amenities, avg_rating, review_count)
    VALUES (
        1, 'Collaboration Commons', 'Group study area with whiteboards and movable furniture.', '1', 40, 'loud', 
        'https://lib.uconn.edu/wp-content/uploads/2015/03/collaboration-space.jpg', 
        ARRAY['Whiteboards', 'Group Tables', 'Power Outlets', 'Flexible Seating'], 
        5.0, 1
    ) RETURNING room_id INTO r_id;

    INSERT INTO public.reviews (room_id, floor_id, building_id, text, rating_outlets, rating_food, rating_temperature, rating_bathroom)
    VALUES (r_id, '1', '1', 'Best spot for group projects! Whiteboards are super helpful and the space is designed well.', 5, 5, 5, 5);

    -- HBL Floor 2: Quiet Study Zone
    INSERT INTO public.rooms (spot_id, name, description, floor_level, capacity, noise_level, image_url, amenities, avg_rating, review_count)
    VALUES (
        1, 'Quiet Study Zone', 'Silent study area with individual carrels and desk lamps.', '2', 60, 'quiet', 
        'https://lib.uconn.edu/wp-content/uploads/2016/01/quiet-study.jpg', 
        ARRAY['Individual Carrels', 'Desk Lamps', 'Power Outlets', 'Silent Zone'], 
        5.0, 1
    ) RETURNING room_id INTO r_id;

    INSERT INTO public.reviews (room_id, floor_id, building_id, text, rating_outlets, rating_food, rating_temperature, rating_bathroom)
    VALUES (r_id, '2', '1', 'Absolutely silent. Perfect for concentration. Every seat has an outlet and desk lamp.', 5, 5, 5, 5);

    -- Wilbur Cross (Spot 2) Floor 1: Lobby Study Area
    INSERT INTO public.rooms (spot_id, name, description, floor_level, capacity, noise_level, image_url, amenities, avg_rating, review_count)
    VALUES (
        2, 'Lobby Study Area', 'Open lobby area with casual seating and natural light.', '1', 30, 'moderate', 
        'https://today.uconn.edu/wp-content/uploads/2015/09/wilbur-cross-lobby.jpg', 
        ARRAY['Natural Light', 'Casual Seating', 'Coffee Shop Nearby'], 
        4.0, 1
    ) RETURNING room_id INTO r_id;

    INSERT INTO public.reviews (room_id, floor_id, building_id, text, rating_outlets, rating_food, rating_temperature, rating_bathroom)
    VALUES (r_id, '1', '2', 'Good for casual studying. A bit noisy but the atmosphere is nice.', 4, 3, 4, 3);

    -- Monteith (Spot 3) Floor 1: Common Area
    INSERT INTO public.rooms (spot_id, name, description, floor_level, capacity, noise_level, image_url, amenities, avg_rating, review_count)
    VALUES (
        3, 'Common Area', 'Multi-purpose study space with flexible seating.', '1', 50, 'moderate', 
        'https://today.uconn.edu/wp-content/uploads/2014/03/monteith-study.jpg', 
        ARRAY['Flexible Seating', 'Vending Machines', 'Power Outlets'], 
        3.5, 1
    ) RETURNING room_id INTO r_id;

    INSERT INTO public.reviews (room_id, floor_id, building_id, text, rating_outlets, rating_food, rating_temperature, rating_bathroom)
    VALUES (r_id, '1', '3', 'Decent spot. Not too crowded but lighting could be better.', 3, 3, 3, 4);

    -- Gant (Spot 4) Floor 2: Science Study Lounge
    INSERT INTO public.rooms (spot_id, name, description, floor_level, capacity, noise_level, image_url, amenities, avg_rating, review_count)
    VALUES (
        4, 'Science Study Lounge', 'Modern study lounge with collaborative and individual spaces.', '2', 80, 'quiet', 
        'https://campuspress.yale.edu/gant/files/2019/03/study-lounge.jpg', 
        ARRAY['Modern Furniture', 'Power Outlets', 'Whiteboards', 'Printer Access'], 
        4.8, 2
    ) RETURNING room_id INTO r_id;

    INSERT INTO public.reviews (room_id, floor_id, building_id, text, rating_outlets, rating_food, rating_temperature, rating_bathroom)
    VALUES 
    (r_id, '2', '4', 'Amazing space! Great for STEM students. Tons of outlets and the WiFi is super fast.', 5, 4, 5, 5),
    (r_id, '2', '4', 'Love the modern design. Perfect for group work or solo studying.', 5, 4, 4, 5);

    -- Science 1 (Spot 5) Floor 1: Research Commons
    INSERT INTO public.rooms (spot_id, name, description, floor_level, capacity, noise_level, image_url, amenities, avg_rating, review_count)
    VALUES (
        5, 'Research Commons', 'Quiet research area designed for graduate students and researchers.', '1', 35, 'quiet', 
        'https://uconn.edu/content/uploads/2018/11/science-commons.jpg', 
        ARRAY['Individual Workstations', 'Power Outlets', 'Research Resources', 'Silent Zone'], 
        5.0, 1
    ) RETURNING room_id INTO r_id;

    INSERT INTO public.reviews (room_id, floor_id, building_id, text, rating_outlets, rating_food, rating_temperature, rating_bathroom)
    VALUES (r_id, '1', '5', 'Excellent facility for focused research work. Very quiet and well-equipped.', 5, 3, 5, 5);

    -- ITEB (Spot 6) Floor 1: Engineering Study Hub
    INSERT INTO public.rooms (spot_id, name, description, floor_level, capacity, noise_level, image_url, amenities, avg_rating, review_count)
    VALUES (
        6, 'Engineering Study Hub', 'Tech-focused study area with computer stations and collaboration spaces.', '1', 70, 'moderate', 
        'https://engineering.uconn.edu/wp-content/uploads/sites/2259/2015/11/iteb-study.jpg', 
        ARRAY['Computer Stations', 'Power Outlets Everywhere', '3D Printers', 'Tech Support'], 
        4.8, 2
    ) RETURNING room_id INTO r_id;

    INSERT INTO public.reviews (room_id, floor_id, building_id, text, rating_outlets, rating_food, rating_temperature, rating_bathroom)
    VALUES 
    (r_id, '1', '6', 'Best WiFi on campus! Perfect for engineering students. Outlets at every seat.', 5, 4, 5, 4),
    (r_id, '1', '6', 'Great tech resources. Can get a bit noisy with group projects but overall fantastic.', 4, 3, 4, 4);

    -- ITEB (Spot 6) Floor 2: Collaboration Lab
    INSERT INTO public.rooms (spot_id, name, description, floor_level, capacity, noise_level, image_url, amenities, avg_rating, review_count)
    VALUES (
        6, 'Collaboration Lab', 'Open lab space for team projects with presentation screens.', '2', 45, 'loud', 
        'https://engineering.uconn.edu/wp-content/uploads/sites/2259/2016/03/collab-lab.jpg', 
        ARRAY['Presentation Screens', 'Whiteboards', 'Power Outlets', 'Project Tables'], 
        4.0, 1
    ) RETURNING room_id INTO r_id;

    INSERT INTO public.reviews (room_id, floor_id, building_id, text, rating_outlets, rating_food, rating_temperature, rating_bathroom)
    VALUES (r_id, '2', '6', 'Perfect for team projects. Presentation screens are super helpful for practicing.', 4, 3, 4, 4);

END $$;
