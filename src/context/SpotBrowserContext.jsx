import { createContext, useContext, useState, useRef } from 'react';

const SpotBrowserContext = createContext();

export const SpotBrowserProvider = ({ children }) => {
    // Persistent State
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState({
        hasWifi: false,
        hasOutlets: false,
        isQuiet: false,
        hasFood: false,
    });
    const [lastClickedId, setLastClickedId] = useState(null);

    // Use a ref for scroll position to avoid re-renders on scroll
    // But we need to save it when navigation happens.
    // Actually, simple state is fine if we only update it on click/unmount.
    const [scrollPosition, setScrollPosition] = useState(0);

    const value = {
        searchQuery, setSearchQuery,
        filters, setFilters,
        lastClickedId, setLastClickedId,
        scrollPosition, setScrollPosition
    };

    return (
        <SpotBrowserContext.Provider value={value}>
            {children}
        </SpotBrowserContext.Provider>
    );
};

export const useSpotBrowser = () => {
    const context = useContext(SpotBrowserContext);
    if (!context) {
        throw new Error('useSpotBrowser must be used within a SpotBrowserProvider');
    }
    return context;
};
