import { createClient } from '@supabase/supabase-js'

// Hardcoded for debug - using anon key from src/supabaseClient.js
const supabaseUrl = 'https://ezzzhvzjhybvbhmdsobw.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6enpodnpqaHlidmJobWRzb2J3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1OTIxMDcsImV4cCI6MjA3NzE2ODEwN30.96lWQdKQsctHGOK57VQ9lAi3TZ_cpH9nzR6kMSzxtWw'

const supabase = createClient(supabaseUrl, supabaseKey)

async function testFetch() {
    console.log("--- DEBUG REVIEWS FETCH ---");

    // 1. Fetch ANY reviews (limit 5) to see if table is readable
    console.log("1. Fetching first 5 reviews...");
    const { data: all, error: allError } = await supabase
        .from('reviews')
        .select('*')
        .limit(5);

    if (allError) {
        console.error("❌ Error fetching ANY reviews:", allError);
    } else {
        console.log(`✅ Fetched ${all.length} total reviews.`);
        if (all.length > 0) console.log("Sample:", all[0]);
    }

    // 2. Fetch specific room 26
    console.log("\n2. Fetching reviews for room_id 26...");
    const { data: room, error: roomError } = await supabase
        .from('reviews')
        .select('*')
        .eq('room_id', 26);

    if (roomError) {
        console.error("❌ Error fetching room 26:", roomError);
    } else {
        console.log(`✅ Fetched ${room.length} reviews for room 26.`);
        if (room.length === 0) {
            console.warn("⚠️  Zero results for room 26! This strongly suggests RLS blocking if data exists.");
        } else {
            console.log("Sample:", room[0]);
        }
    }
}

testFetch();
