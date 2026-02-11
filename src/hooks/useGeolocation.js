import { useState, useEffect, useRef } from 'react';

export function useGeolocation(options = {}) {
    const [location, setLocation] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const watchIdRef = useRef(null);

    // Default options
    const settings = {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
        ...options
    };

    useEffect(() => {
        if (!navigator.geolocation) {
            setError(new Error("Geolocation not supported"));
            setLoading(false);
            return;
        }

        const handleSuccess = (pos) => {
            const { latitude, longitude, accuracy } = pos.coords;
            setLocation({
                latitude,
                longitude,
                accuracy,
                timestamp: pos.timestamp
            });
            setLoading(false);
            setError(null);
        };

        const handleError = (err) => {
            setError(err);
            setLoading(false);
        };

        // Start watching
        watchIdRef.current = navigator.geolocation.watchPosition(
            handleSuccess,
            handleError,
            settings
        );

        return () => {
            if (watchIdRef.current) {
                navigator.geolocation.clearWatch(watchIdRef.current);
            }
        };
    }, []); // Empty dependency array = run on mount only (and unmount)

    return { location, error, loading };
}
