import { useContext } from 'react';
import { FavoritesContext } from '../context/FavoritesContext';

/**
 * useFavorites Hook
 * Manages fetching and toggling study spot favorites for authenticated users.
 */
export function useFavorites() {
    const context = useContext(FavoritesContext);
    if (context === undefined) {
        throw new Error('useFavorites must be used within a FavoritesProvider');
    }
    return context;
}
