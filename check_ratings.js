
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ezzzhvzjhybvbhmdsobw.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6enpodnpqaHlidmJobWRzb2J3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1OTIxMDcsImV4cCI6MjA3NzE2ODEwN30.96lWQdKQsctHGOK57VQ9lAi3TZ_cpH9nzR6kMSzxtWw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkRatings() {
    console.log("Checking room ratings...");

    const { data, error } = await supabase
        .from('rooms')
        .select('room_id, name, spot_id, avg_rating, review_count')
        .limit(10);

    if (error) {
        console.error("Error:", error);
    } else {
        console.table(data);

        const hasRatings = data.some(r => r.avg_rating > 0);
        console.log("Has at least one room with rating > 0:", hasRatings);
    }
}

checkRatings();
