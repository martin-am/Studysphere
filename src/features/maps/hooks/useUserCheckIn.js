import { useState, useEffect } from 'react';
import { supabase } from '../../../supabaseClient';

export function useUserCheckIn() {
    const [activeCheckIn, setActiveCheckIn] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Get persistent client ID
    const getAnonClientId = () => {
        const key = 'anon_client_uuid';
        let clientId = localStorage.getItem(key);
        if (!clientId) {
            clientId = crypto.randomUUID();
            localStorage.setItem(key, clientId);
        }
        return clientId;
    };

    const clientId = getAnonClientId();

    // Load initial state
    useEffect(() => {
        fetchActiveCheckIn();
    }, [clientId]);

    const fetchActiveCheckIn = async () => {
        setLoading(true);
        const { data } = await supabase
            .from('check_ins')
            .select('*')
            .eq('client_id', clientId)
            .is('checked_out_at', null)
            .maybeSingle();

        setActiveCheckIn(data);
        setLoading(false);
    };

    const handleCheckIn = async (locationId, roomId = null) => {
        setError('');
        // 1. CHECK: Does this user already have a row in the table?
        const { data: existingRows, error: fetchError } = await supabase
            .from('check_ins')
            .select('id')
            .eq('client_id', clientId)
            .limit(1);

        if (fetchError) {
            console.error("Error checking existence:", fetchError);
            setError("Network error. Please try again.");
            return false;
        }

        let data, error;

        // 2. DECIDE: Update existing OR Insert new
        if (existingRows && existingRows.length > 0) {
            // REUSE: Update the location_id to the NEW spot, reset created_at to NOW
            // Also update room_id (nullable)
            const rowId = existingRows[0].id;
            const response = await supabase
                .from('check_ins')
                .update({
                    location_id: locationId,
                    room_id: roomId, // Can be null
                    created_at: new Date().toISOString(), // Reset the clock
                    checked_out_at: null // Make them active again
                })
                .eq('id', rowId)
                .select()
                .single();

            data = response.data;
            error = response.error;
        } else {
            // CREATE: Brand new user
            const response = await supabase
                .from('check_ins')
                .insert({
                    location_id: locationId,
                    room_id: roomId,
                    client_id: clientId,
                    created_at: new Date().toISOString(),
                    checked_out_at: null
                })
                .select()
                .single();

            data = response.data;
            error = response.error;
        }

        if (error) {
            setError("Failed to check in.");
            return false;
        } else {
            setActiveCheckIn(data);
            return true;
        }
    };

    const handleCheckOut = async () => {
        // if (!activeCheckIn) return; // Removed to fix stale closure bug with setTimeout

        const { error } = await supabase
            .from('check_ins')
            .update({ checked_out_at: new Date().toISOString() })
            .eq('client_id', clientId)
            .is('checked_out_at', null);

        if (error) {
            setError("Failed to check out.");
            return false;
        } else {
            setActiveCheckIn(null);
            return true;
        }
    };

    return { activeCheckIn, handleCheckIn, handleCheckOut, loading, error };
}
