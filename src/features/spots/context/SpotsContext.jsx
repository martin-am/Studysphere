import { createContext, useContext, useState, useEffect } from 'react';
import { getSpots } from '../../../features/spots/services/spotsService';

const SpotsContext = createContext();

export function SpotsProvider({ children }) {
    const [spots, setSpots] = useState(() => {
        // Init from localStorage if available
        const cached = localStorage.getItem('spots_cache');
        return cached ? JSON.parse(cached) : [];
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function fetchSpots() {
            try {
                // If we have cached data, we're technically "loaded" from UI perspective, but re-fetching in bg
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

    return (
        <SpotsContext.Provider value={{ spots, loading, error }}>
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
