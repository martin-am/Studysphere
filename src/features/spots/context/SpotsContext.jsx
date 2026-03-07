import { createContext, useContext, useState, useEffect } from 'react';
import { getSpots, fetchBusynessData } from '../services/spotsService';
import { supabase } from '../../../supabaseClient';

const SpotsContext = createContext();

export function SpotsProvider({ children }) {
    const [spots, setSpots] = useState(() => {
        // Init from localStorage if available
        const cached = localStorage.getItem('spots_cache');
        return cached ? JSON.parse(cached) : [];
    });
    const [busynessMap, setBusynessMap] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // 1. Fetch Static Data (Once)
    useEffect(() => {
        async function fetchSpots() {
            try {
                if (spots.length === 0) setLoading(true);
                const data = await getSpots();
                setSpots(data);
                localStorage.setItem('spots_cache', JSON.stringify(data));
            } catch (err) {
                console.error("Failed to load spots:", err);
                setError(err);
            } finally {
                setLoading(false);
            }
        }
        fetchSpots();
    }, []);

    // 2. Fetch Busyness Data (Polling + Realtime)
    useEffect(() => {
        if (spots.length === 0) return; // Wait for spots to load

        // Function to fetch latest busyness
        const updateBusyness = async () => {
            try {
                const newMap = await fetchBusynessData();
                setBusynessMap(newMap);
            } catch (err) {
                console.error("Failed to update busyness:", err);
            }
        };

        // Initial fetch
        updateBusyness();

        // Poll every 5 seconds
        const intervalId = setInterval(updateBusyness, 5000);

        // Realtime Subscription to Check-ins
        const checkInsChannel = supabase
            .channel('public:check_ins')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'check_ins' }, (payload) => {
                // Immediate update on change
                updateBusyness();
            })
            .subscribe();

        // Realtime Subscription to Location Pings
        const pingsChannel = supabase
            .channel('public:live_location_pings')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'live_location_pings' }, (payload) => {
                // Immediate update on change
                updateBusyness();
            })
            .subscribe();

        return () => {
            clearInterval(intervalId);
            supabase.removeChannel(checkInsChannel);
            supabase.removeChannel(pingsChannel);
        };
    }, [spots]);

    // 3. Merge Static + Busyness
    const spotsWithBusyness = spots.map(spot => {
        // Logic duplicated from service to ensure consistency locally
        // We know 'total_floors' etc are in our transformed 'spot' object,
        // but we need 'capacity'. 
        // NOTE: getSpots returns transformed objects. We need to preserve capacity or guess it.
        // Current getSpots doesn't return raw capacity in the object, only calculated busyness.
        // We should update getSpots to return capacity so we can recalculate here.
        // For now, let's assume default capacity logic or try to access it.
        // Actually, getSpots *already* calculates busyness based on initial load.
        // We are overriding it here.

        // We need a way to know the capacity to calculate percentage.
        // Let's assume a standard capacity or extract it if stored.
        // Since we don't store capacity in the transformed object (oops), 
        // we will assume 50 (based on service fallback) or update service to return it.
        // Let's update service to return 'capacity' in the spot object.

        const score = busynessMap[spot.id] || 0;
        const capacity = spot.capacity || 50; // Fallback if not added to service yet
        const pct = Math.round((Number(score) / capacity) * 100);

        return {
            ...spot,
            busynessPercentage: pct
        };
    });

    return (
        <SpotsContext.Provider value={{ spots: spotsWithBusyness, loading, error }}>
            {children}
        </SpotsContext.Provider>
    );
}

export function useSpots() {
    const context = useContext(SpotsContext);
    if (!context) {
        throw new Error('useSpots must be used within a SpotsProvider');
    }
    return context;
}
