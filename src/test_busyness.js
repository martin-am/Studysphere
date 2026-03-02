import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ezzzhvzjhybvbhmdsobw.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6enpodnpqaHlidmJobWRzb2J3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1OTIxMDcsImV4cCI6MjA3NzE2ODEwN30.96lWQdKQsctHGOK57VQ9lAi3TZ_cpH9nzR6kMSzxtWw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
    console.log("Calling get_spots_busyness...");
    const { data, error } = await supabase.rpc('get_spots_busyness');
    if (error) {
        console.error("RPC Error:", error);
    } else {
        console.log("RPC Data:", data);
    }

    console.log("\nCalling check_ins count directly...");
    const { data: checkins, error: checkinsError } = await supabase.from('check_ins').select('*').is('checked_out_at', null);
    if (checkinsError) {
        console.error("Checkins Error:", checkinsError);
    } else {
        console.log(`Active checkins: ${checkins.length}`);
        console.log(checkins.map(c => ({ id: c.id, location_id: c.location_id, client_id: c.client_id })));
    }

    process.exit(0);
}

test();
