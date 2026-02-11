
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ezzzhvzjhybvbhmdsobw.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6enpodnpqaHlidmJobWRzb2J3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1OTIxMDcsImV4cCI6MjA3NzE2ODEwN30.96lWQdKQsctHGOK57VQ9lAi3TZ_cpH9nzR6kMSzxtWw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verifyScienceOne() {
    console.log("Verifying Science One (Spot ID 5)...");

    // Fetch all rooms for Spot 5
    const { data, error } = await supabase
        .from('rooms')
        .select('*')
        .eq('spot_id', 5);

    if (error) {
        console.error("Error:", error);
        return;
    }

    console.log(`Found ${data.length} rooms for Science One.`);

    // Inspect Floor Levels
    const floorLevels = [...new Set(data.map(r => r.floor_level))];
    console.log("Distinct Floor Levels (raw):", floorLevels.map(f => `'${f}'`));

    // Inspect G01/G02 specifically
    const targetRooms = data.filter(r => r.name.includes('G01') || r.name.includes('G02'));

    if (targetRooms.length > 0) {
        console.log("\nTarget Rooms Details:");
        targetRooms.forEach(r => {
            console.log({
                id: r.room_id,
                name: `'${r.name}'`,
                floor_level: `'${r.floor_level}'`,
                floor_code: `'${r.floor_code}'` // Check if this column still exists or if it's confusing things
            });
        });
    } else {
        console.log("\nCRITICAL: G01/G02 NOT found in Spot 5 query results!");
    }
}

verifyScienceOne();
