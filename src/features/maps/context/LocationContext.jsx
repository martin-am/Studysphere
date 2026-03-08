import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from '../../../supabaseClient';
import { getAppClientIdSync } from '../../../services/authService';

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
    const [location, setLocation] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const watchIdRef = useRef(null);

    // 1. Load from Cache on Mount
    useEffect(() => {
        try {
            const cached = localStorage.getItem('cached_user_location');
            if (cached) {
                const parsed = JSON.parse(cached);
                // Check if fresh enough (e.g., 30 mins)
                // If specific requirement for "ASAP", we can be lenient or strict.
                // Let's settle on 1 hour for "initial" state to prevent "double tap" feeling,
                // but real check-in verification logic will use strict geofence anyway.
                // If the cached location is "Too Far", they get an error, which is better than "Double Tap".
                const age = Date.now() - parsed.timestamp;
                if (age < 1000 * 60 * 60) { // 1 hour
                    setLocation(parsed);
                    setLoading(false); // We have *something*
                }
            }
        } catch (e) {
            console.error("Failed to parse cached location", e);
        }
    }, []);

    // 2. Start Watching Live
    useEffect(() => {
        if (!navigator.geolocation) {
            setError(new Error("Geolocation not supported"));
            return;
        }

        const handleSuccess = (pos) => {
            const { latitude, longitude, accuracy } = pos.coords;
            const newLoc = {
                latitude,
                longitude,
                accuracy,
                timestamp: Date.now() // Use current time for our cache
            };

            setLocation(newLoc);
            setLoading(false);
            setError(null);

            // Update Cache
            localStorage.setItem('cached_user_location', JSON.stringify(newLoc));

            // Sync to Database (live_location_pings)
            const clientId = getAppClientIdSync();
            if (clientId) {
                // Throttle updates (e.g., once every 2 mins) to avoid spamming DB
                const lastDbUpdate = localStorage.getItem('last_location_db_update');
                const now = Date.now();
                if (!lastDbUpdate || now - parseInt(lastDbUpdate) > 1000 * 120) { // 2 minutes
                    const updateDb = async () => {
                        try {
                            const { error: upsertError } = await supabase
                                .from('live_location_pings')
                                .upsert({
                                    client_id: clientId,
                                    // Use explicit casting or text format for PostGIS geography if needed, 
                                    // but Supabase JS client handles GeoJSON-like objects or WKT often.
                                    // For simple points: `POINT(lon lat)` or standard GeoJSON
                                    current_location: `POINT(${longitude} ${latitude})`,
                                    last_ping_at: new Date().toISOString()
                                }, { onConflict: 'client_id' });

                            if (!upsertError) {
                                localStorage.setItem('last_location_db_update', now.toString());
                            } else {
                                console.error("Failed to sync location to DB:", upsertError);
                            }
                        } catch (err) {
                            console.error("Error syncing location:", err);
                        }
                    };
                    updateDb();
                }
            }
        };

        const handleError = (err) => {
            setError(err);
            setLoading(false);
        };

        const options = {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 0
        };

        watchIdRef.current = navigator.geolocation.watchPosition(
            handleSuccess,
            handleError,
            options
        );

        return () => {
            if (watchIdRef.current) {
                navigator.geolocation.clearWatch(watchIdRef.current);
            }
        };
    }, []);

    return (
        <LocationContext.Provider value={{ location, error, loading }}>
            {children}
        </LocationContext.Provider>
    );
}

export function useLocationContext() {
    return useContext(LocationContext);
}
