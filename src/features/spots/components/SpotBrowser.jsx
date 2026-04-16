// src/components/SpotBrowser.jsx
import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { List, LayoutGrid, Grid3X3, ChevronLeft, ChevronRight } from 'lucide-react';
import SpotCard from './SpotCard';
import '../Spots.css';

const ACTIVE_FILTER_BORDER = 'var(--text-primary)';
const ACTIVE_FILTER_TEXT = 'var(--text-primary)';
const ACTIVE_FILTER_BG = 'var(--bg-secondary)';

export default function SpotBrowser({ spots, selectedSpot, onSelectSpot, showFavorite = true }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilters, setActiveFilters] = useState([]);
    const [sortBy, setSortBy] = useState('rating'); // rating, reviews, newest

    // View Mode State
    const [viewMode, setViewMode] = useState(() => {
        return localStorage.getItem('spotBrowserViewMode') || 'list';
    });

    const handleViewModeChange = (mode) => {
        setViewMode(mode);
        localStorage.setItem('spotBrowserViewMode', mode);
    };

    const filtersRef = useRef(null);
    const [canScrollFiltersLeft, setCanScrollFiltersLeft] = useState(false);
    const [canScrollFiltersRight, setCanScrollFiltersRight] = useState(false);

    const checkFiltersScroll = () => {
        if (filtersRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = filtersRef.current;
            setCanScrollFiltersLeft(scrollLeft > 0);
            setCanScrollFiltersRight(Math.ceil(scrollLeft + clientWidth) < scrollWidth - 1);
        }
    };

    useEffect(() => {
        checkFiltersScroll();
        const timeout = setTimeout(checkFiltersScroll, 100);
        window.addEventListener('resize', checkFiltersScroll);
        return () => {
            window.removeEventListener('resize', checkFiltersScroll);
            clearTimeout(timeout);
        };
    }, []);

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

        const normalizeSearchToken = (value = '') =>
            String(value).toLowerCase().replace(/[_-]/g, ' ').trim();

        const getAmenityTokens = (amenities) => {
            if (!amenities) return [];
            if (Array.isArray(amenities)) return amenities.map(normalizeSearchToken);
            if (typeof amenities === 'string') return [normalizeSearchToken(amenities)];
            if (typeof amenities === 'object') {
                return Object.keys(amenities)
                    .filter((key) => Boolean(amenities[key]))
                    .map(normalizeSearchToken);
            }
            return [];
        };

        // 1. Search
        if (searchQuery) {
            const q = normalizeSearchToken(searchQuery);
            result = result.filter((s) => {
                const searchable = [
                    s.name || '',
                    s.description || '',
                    ...(Array.isArray(s.tags) ? s.tags : []),
                    ...getAmenityTokens(s.amenities),
                ].map(normalizeSearchToken);

                return searchable.some((token) => token.includes(q));
            });
        }

        // 2. Filter chips
        if (activeFilters.length > 0) {
            result = result.filter(s => {
                // Check tags and amenities (normalize 'natural_light' to 'natural light' etc)
                const sTags = [
                    ...(Array.isArray(s.tags) ? s.tags : []),
                    ...getAmenityTokens(s.amenities),
                ].map(normalizeSearchToken);
                return activeFilters.every(f =>
                    sTags.some(t => t.includes(normalizeSearchToken(f)))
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
        <div className="spot-browser" style={{ height: '100%', width: '100%', minWidth: 0, display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)' }}>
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
                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="8"></circle>
                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                        </svg>
                    </span>
                </div>

                {/* Filters Row */}
                <div className="scroll-arrow-container">
                    {canScrollFiltersLeft && (
                        <button 
                          type="button"
                          className="scroll-arrow-btn scroll-arrow-btn--left" 
                          onClick={() => filtersRef.current.scrollBy({ left: -150, behavior: 'smooth' })}
                        >
                            <ChevronLeft size={20} strokeWidth={2.5} />
                        </button>
                    )}
                    
                    <div 
                        ref={filtersRef}
                        onScroll={checkFiltersScroll}
                        style={{
                            display: 'flex',
                            flex: 1,
                            gap: '8px',
                            overflowX: 'auto',
                            paddingBottom: '4px',
                            scrollbarWidth: 'none',
                            msOverflowStyle: 'none',
                            scrollBehavior: 'smooth'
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
                                    border: isActive ? `1px solid ${ACTIVE_FILTER_BORDER}` : '1px solid var(--border-color)',
                                    backgroundColor: isActive ? ACTIVE_FILTER_BG : 'var(--bg-primary)',
                                    color: isActive ? ACTIVE_FILTER_TEXT : 'var(--text-secondary)',
                                    fontSize: '0.85rem',
                                    fontWeight: isActive ? 600 : 500,
                                    whiteSpace: 'nowrap',
                                    cursor: 'pointer',
                                    boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {f.label}
                            </button>
                        );
                    })}
                    </div>
                    {canScrollFiltersRight && (
                        <button 
                          type="button"
                          className="scroll-arrow-btn scroll-arrow-btn--right" 
                          onClick={() => filtersRef.current.scrollBy({ left: 150, behavior: 'smooth' })}
                        >
                            <ChevronRight size={20} strokeWidth={2.5} />
                        </button>
                    )}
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

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {/* View Toggle */}
                    <div className="view-toggle-container">
                        <button
                            className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                            onClick={() => handleViewModeChange('list')}
                            aria-label="List view"
                            title="List View"
                        >
                            <List size={18} />
                        </button>
                        <button
                            className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                            onClick={() => handleViewModeChange('grid')}
                            aria-label="Large grid view"
                            title="Large Grid"
                        >
                            <LayoutGrid size={18} />
                        </button>
                        <button
                            className={`view-toggle-btn ${viewMode === 'grid-small' ? 'active' : ''}`}
                            onClick={() => handleViewModeChange('grid-small')}
                            aria-label="Small grid view"
                            title="Small Grid"
                        >
                            <Grid3X3 size={18} />
                        </button>
                    </div>

                    {/* Sort Dropdown */}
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
            </div>

            {/* List */}
            <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '16px', paddingBottom: '100px' }}>
                <div className={`spots-grid view-${viewMode} spots-grid--sidebar`} style={{ display: 'grid', width: '100%' }}>
                    <AnimatePresence mode='popLayout'>
                        {sortedAndFilteredSpots.map(spot => (
                            <motion.div
                                layout
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ duration: 0.2 }}
                                key={spot.id}
                                style={{ minWidth: 0, width: '100%' }}
                            >
                                <SpotCard
                                    spot={spot}
                                    viewMode={viewMode}
                                    isSelected={selectedSpot?.id === spot.id}
                                    onClick={() => onSelectSpot(spot)}
                                    showFavorite={showFavorite}
                                />
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>

                {sortedAndFilteredSpots.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '12px', opacity: 0.5 }}>
                            <circle cx="11" cy="11" r="8"></circle>
                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                        </svg>
                        <p>No spots found matching your filters.</p>
                        <button
                            onClick={() => { setActiveFilters([]); setSearchQuery(''); }}
                            style={{
                                marginTop: '12px',
                                background: 'var(--bg-secondary)',
                                border: '1px solid var(--border-color)',
                                color: 'var(--text-primary)',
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
