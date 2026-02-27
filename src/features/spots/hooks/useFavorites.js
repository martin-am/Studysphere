import { useState, useEffect } from 'react';
import { supabase } from '../../../supabaseClient';

/**
 * useFavorites Hook
 * Manages fetching and toggling study spot favorites for authenticated users.
 */
export function useFavorites() {
    const [favorites, setFavorites] = useState([]); // Array of spot_ids
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [user, setUser] = useState(null);

    useEffect(() => {
        // Initial user fetch
        supabase.auth.getUser().then(({ data: { user } }) => {
            setUser(user);
        });

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user || null);
        });

        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (user) {
            fetchFavorites();
        } else {
            setFavorites([]);
            setLoading(false);
        }
    }, [user]);

    const fetchFavorites = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('user_favorites')
            .select('spot_id')
            .eq('user_id', user.id);

        if (error) {
            console.error('Error fetching favorites:', error);
            setError(error.message);
        } else {
            setFavorites(data.map(f => Number(f.spot_id)));
        }
        setLoading(false);
    };

    /**
     * Toggles a spot's favorite status
     * @param {number} spotId - The ID of the study spot
     */
    const toggleFavorite = async (spotId) => {
        if (!user) {
            return { success: false, message: 'Please sign in to favorite spots.' };
        }

        const sid = Number(spotId);
        const isFavorite = favorites.includes(sid);

        if (isFavorite) {
            // Remove from favorites
            const { error } = await supabase
                .from('user_favorites')
                .delete()
                .eq('user_id', user.id)
                .eq('spot_id', sid);

            if (error) {
                console.error('Error removing favorite:', error);
                return { success: false, message: error.message };
            }

            setFavorites(prev => prev.filter(id => id !== sid));
            return { success: true, message: 'Removed from favorites' };
        } else {
            // Add to favorites
            const { error } = await supabase
                .from('user_favorites')
                .insert({ user_id: user.id, spot_id: sid });

            if (error) {
                console.error('Error adding favorite:', error);
                return { success: false, message: error.message };
            }

            setFavorites(prev => [...prev, sid]);
            return { success: true, message: 'Added to favorites' };
        }
    };

    return { favorites, toggleFavorite, loading, error, isAuthed: !!user };
}
