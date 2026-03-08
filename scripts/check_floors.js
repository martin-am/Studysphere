
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ezzzhvzjhybvbhmdsobw.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6enpodnpqaHlidmJobWRzb2J3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1OTIxMDcsImV4cCI6MjA3NzE2ODEwN30.96lWQdKQsctHGOK57VQ9lAi3TZ_cpH9nzR6kMSzxtWw';

const supabase = createClient(supabaseUrl, supabaseKey);

async function inspectRooms() {
    console.log("Inspecting rooms...");

    // 1. Check for duplicates (same name, spot_id, floor_level)
    const { data: allRooms, error } = await supabase
        .from('rooms')
        .select('room_id, name, spot_id, floor_level, created_at, current_status');

    if (error) {
        console.error("Error fetching rooms:", error);
        return;
    }

    const counts = {};
    allRooms.forEach(r => {
        // Normalize name to check for case-insensitive duplicates
        const normName = r.name.toLowerCase().trim();
        const key = `${r.spot_id}|${r.floor_level}|${normName}`;
        if (!counts[key]) counts[key] = [];
        counts[key].push(r);
    });

    console.log("\n--- Potential Duplicates ---");
    let dupCount = 0;
    Object.keys(counts).forEach(key => {
        if (counts[key].length > 1) {
            console.log(`Key: ${key} -> Count: ${counts[key].length}`);
            // console.log(counts[key].map(r => `${r.room_id} (${r.created_at})`));
            dupCount++;
        }
    });
    console.log(`Total duplicate sets found: ${dupCount}`);

    // 2. Search for G01, G02
    console.log("\n--- Looking for G01, G02 ---");
    const missing = allRooms.filter(r => r.name.toUpperCase().includes('G01') || r.name.toUpperCase().includes('G02'));
    if (missing.length > 0) {
        console.table(missing);
    } else {
        console.log("No rooms found with G01 or G02 in name.");
    }
}

inspectRooms();
