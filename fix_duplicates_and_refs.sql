
DO $$
DECLARE
    r RECORD;
    keeper_id BIGINT;
    ids BIGINT[];
BEGIN
    -- Loop through identifying groups of duplicates
    FOR r IN
        SELECT spot_id, floor_level, lower(trim(name)) as lname, array_agg(room_id ORDER BY room_id) as id_list
        FROM public.rooms
        GROUP BY spot_id, floor_level, lower(trim(name))
        HAVING count(*) > 1
    LOOP
        ids := r.id_list;
        keeper_id := ids[1]; -- Keep the first one (smallest ID)
        
        RAISE NOTICE 'Deduplicating % (Keep %, Delete %)', r.lname, keeper_id, ids[2:];

        -- Update references in REVIEWS
        UPDATE public.reviews 
        SET room_id = keeper_id 
        WHERE room_id = ANY(ids[2:]);

        -- Update references in FEED_POSTS (if any)
        UPDATE public.feed_posts 
        SET room_id = keeper_id 
        WHERE room_id = ANY(ids[2:]);
        
        -- Delete the duplicate rooms
        DELETE FROM public.rooms 
        WHERE room_id = ANY(ids[2:]);
    END LOOP;
END $$;
