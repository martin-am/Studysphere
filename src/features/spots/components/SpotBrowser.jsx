// src/components/SpotBrowser.jsx
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SpotCard from '../../../features/spots/components/SpotCard';

export default function SpotBrowser({ spots, selectedSpot, onSelectSpot, showFavorite = true }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilters, setActiveFilters] = useState([]);
    const [sortBy, setSortBy] = useState('rating'); // rating, reviews, newest

    const filters = [
        { id: 'quiet', label: 'Quiet' },
        { id: 'outlets', label: 'Outlets' },
        { id: 'natural_light', label: 'Natural Light' },
        { id: 'whiteboards', label: 'Whiteboards' },
        { id: 'group', label: 'Group' }
    ];

    const toggleFilter = (filterId) => {
        setActiveFilters(prev =>
            prev.includes(filterId)
                ? prev.filter(f => f !== filterId)
                : [...prev, filterId]
        );
    };

    const sortedAndFilteredSpots = useMemo(() => {
        let result = [...spots];

        // 1. Search
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            result = result.filter(s =>
                s.name.toLowerCase().includes(q) ||
                s.tags.some(t => t.toLowerCase().includes(q))
            );
        }

        // 2. Filter chips
        if (activeFilters.length > 0) {
            result = result.filter(s => {
                // Check tags and amenities (normalize 'natural_light' to 'natural light' etc)
                const sTags = [...(s.tags || []), ...(s.amenities || [])].map(t => t.toLowerCase().replace('_', ' '));
                return activeFilters.every(f =>
                    sTags.some(t => t.includes(f.replace('_', ' ')))
                );
            });
        }

        // 3. Sort
        result.sort((a, b) => {
            if (sortBy === 'rating') return b.avgRating - a.avgRating;
            if (sortBy === 'reviews') return b.reviewCount - a.reviewCount;
            return 0;
        });

        return result;
    }, [spots, searchQuery, activeFilters, sortBy]);

    return (
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)' }}>
            {/* Search & Header */}
            <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)' }}>
                {/* Search Bar */}
                <div style={{
                    position: 'relative',
                    marginBottom: '12px'
                }}>
                    <input
                        type="text"
                        placeholder="Search spots..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{
                            width: '100%',
                            boxSizing: 'border-box', // Fix overflow
                            padding: '10px 12px 10px 40px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-secondary)',
                            color: 'var(--text-primary)',
                            fontSize: '0.95rem',
                            outline: 'none'
                        }}
                    />
                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}>
                        🔍
                    </span>
                </div>

                {/* Filters Row */}
                <div style={{
                    display: 'flex',
                    gap: '8px',
                    overflowX: 'auto',
                    paddingBottom: '4px',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none'
                }}>
                    {filters.map(f => {
                        const isActive = activeFilters.includes(f.id);
                        return (
                            <button
                                key={f.id}
                                onClick={() => toggleFilter(f.id)}
                                style={{
                                    padding: '6px 12px',
                                    borderRadius: '20px',
                                    border: isActive ? '1px solid #007bff' : '1px solid var(--border-color)',
                                    backgroundColor: isActive ? 'rgba(0,123,255,0.1)' : 'var(--bg-primary)',
                                    color: isActive ? '#007bff' : 'var(--text-secondary)',
                                    fontSize: '0.85rem',
                                    whiteSpace: 'nowrap',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {f.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Toolbar (Sort + Count) */}
            <div style={{
                padding: '10px 16px',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: 'var(--bg-tertiary)'
            }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {sortedAndFilteredSpots.length} results
                </span>

                <div style={{ position: 'relative' }}>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        style={{
                            appearance: 'none',
                            backgroundColor: 'var(--bg-secondary)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            padding: '4px 24px 4px 10px',
                            borderRadius: '6px',
                            fontSize: '0.85rem',
                            fontWeight: '500',
                            cursor: 'pointer',
                            outline: 'none',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                        }}
                    >
                        <option value="rating">Top Rated</option>
                        <option value="reviews">Most Reviewed</option>
                    </select>
                    {/* Custom Arrow */}
                    <div style={{
                        position: 'absolute',
                        right: '8px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        pointerEvents: 'none',
                        color: 'var(--text-secondary)',
                        fontSize: '0.7rem'
                    }}>
                        ▼
                    </div>
                </div>
            </div>

            {/* List */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px', paddingBottom: '100px' }}>
                <AnimatePresence mode='popLayout'>
                    {sortedAndFilteredSpots.map(spot => (
                        <div key={spot.id} style={{ marginBottom: '16px' }}>
                            <SpotCard
                                spot={spot}
                                isSelected={selectedSpot?.id === spot.id}
                                onClick={() => onSelectSpot(spot)}
                                showFavorite={showFavorite}
                            />
                        </div>
                    ))}
                </AnimatePresence>

                {sortedAndFilteredSpots.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🤔</div>
                        <p>No spots found matching your filters.</p>
                        <button
                            onClick={() => { setActiveFilters([]); setSearchQuery(''); }}
                            style={{
                                marginTop: '12px',
                                background: 'none',
                                border: '1px solid #007bff',
                                color: '#007bff',
                                padding: '8px 16px',
                                borderRadius: '8px',
                                cursor: 'pointer'
                            }}
                        >
                            Clear Filters
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
