// src/SpotsPage.jsx
import { useState, useMemo, useLayoutEffect, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
// import { studySpots } from './studySpotsData'; // Removed static import
import { useSpots } from '../features/spots/context/SpotsContext';
import { useSpotBrowser } from '../features/spots/context/SpotBrowserContext';
import { useFavorites } from '../features/spots/hooks/useFavorites';
import '../features/spots/Spots.css'; // Import the new CSS
import AmenityIcon from '../features/spots/components/AmenityIcon';
import SpotCard from '../features/spots/components/SpotCard';

// --- Helper Components ---
import RecommendSpotCard from '../features/spots/components/RecommendSpotCard';
import RecommendSpotModal from '../features/spots/components/RecommendSpotModal';

const BusynessBar = ({ percentage }) => {
  const getBusynessColor = (pct) => {
    if (pct >= 80) return '#ef4444'; // Red for very busy
    if (pct >= 60) return '#f59e0b'; // Orange for moderately busy
    if (pct >= 40) return '#eab308'; // Yellow for somewhat busy
    return '#22c55e'; // Green for not busy
  };

  const getBusynessLabel = (pct) => {
    if (pct >= 80) return 'Very Busy';
    if (pct >= 60) return 'Moderately Busy';
    if (pct >= 40) return 'Somewhat Busy';
    return 'Not Busy';
  };

  return (
    <div className="busyness-wrapper">
      <div className="busyness-header">
        <span style={{ color: 'var(--text-secondary)' }}>Live Status</span>
        <span style={{ color: getBusynessColor(percentage) }}>
          {getBusynessLabel(percentage)}
        </span>
      </div>
      <div className="busyness-track">
        <div
          className="busyness-fill"
          style={{
            width: `${percentage}%`,
            backgroundColor: getBusynessColor(percentage),
          }}
        />
      </div>
    </div>
  );
};

export default function SpotsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const skipReturnLayoutOnceRef = useRef(location.state?.skipSpotSharedLayout === true);
  const [sharedLayoutReady, setSharedLayoutReady] = useState(() => !skipReturnLayoutOnceRef.current);
  const {
    searchQuery, setSearchQuery,
    filters, setFilters,
    setLastClickedId,
    scrollPosition, setScrollPosition
  } = useSpotBrowser();
  const { favorites, toggleFavorite } = useFavorites();
  const { spots: studySpots, loading } = useSpots(); // Use context data
  const [isRecommendModalOpen, setIsRecommendModalOpen] = useState(false); // State for Recommend Modal

  // View Mode State
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('spotsViewMode') || 'list';
  });

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    localStorage.setItem('spotsViewMode', mode);
  };

  // Scroll Restoration
  useLayoutEffect(() => {
    const scrollContainer = document.getElementById('main-scroll-container');
    if (scrollContainer) {
      scrollContainer.scrollTop = scrollPosition;
    }
  }, [scrollPosition]);

  // After returning from a building, skip shared layout for one paint cycle, then re-enable for the next open
  useEffect(() => {
    if (!skipReturnLayoutOnceRef.current) return;
    skipReturnLayoutOnceRef.current = false;
    navigate('/spots', { replace: true, state: {} });
    const t = window.setTimeout(() => setSharedLayoutReady(true), 350);
    return () => window.clearTimeout(t);
  }, [navigate]);

  const handleSpotClick = (spot) => {
    const scrollContainer = document.getElementById('main-scroll-container');
    if (scrollContainer) {
      setScrollPosition(scrollContainer.scrollTop);
    }
    setLastClickedId(spot.id);
    navigate(`/spots/${spot.id}`, { state: { fromSpotsList: true } });
  };

  // Filter and search the spots
  const filteredSpots = useMemo(() => {
    return studySpots.filter((spot) => {
      // 1. Search Query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!spot.name.toLowerCase().includes(query) &&
          !spot.nameShort?.toLowerCase().includes(query)) {
          return false;
        }
      }

      // 2. Amenities Filters
      if (filters.hasWifi && !spot.amenities?.hasWifi) return false;
      if (filters.hasOutlets && !spot.amenities?.hasOutlets) return false;
      if (filters.isQuiet && !spot.amenities?.isQuiet) return false;
      if (filters.hasFood && !spot.amenities?.hasFood) return false;

      return true;
    });
  }, [searchQuery, filters, studySpots]);

  const toggleFilter = (key) => {
    setFilters(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleShowOnMap = (spot, event) => {
    event.stopPropagation();
    navigate('/', {
      state: {
        spotToFind: {
          name: spot.name,
          coords: spot.coords
        },
        id: Date.now()
      }
    });
  };

  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="spots-page-container">
      <div className="spots-header">
        <div className="spots-title-row">
          <h2 className="spots-title">Explore Spots</h2>

          <div className="view-toggle-container">
            <button
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => handleViewModeChange('list')}
              aria-label="List view"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
            </button>
            <button
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => handleViewModeChange('grid')}
              aria-label="Grid view"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
            </button>
          </div>
        </div>

        {/* Search & Filter Section */}
        <div className="spots-filters">
          <div className="spots-search-box">
            <input
              type="text"
              placeholder="Search buildings..."
              className="spots-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="spots-filter-chips">
            <button
              className={`filter-chip ${filters.hasWifi ? 'active' : ''}`}
              onClick={() => toggleFilter('hasWifi')}
            >
              <AmenityIcon type="wifi" size={16} /> WiFi
            </button>
            <button
              className={`filter-chip ${filters.hasOutlets ? 'active' : ''}`}
              onClick={() => toggleFilter('hasOutlets')}
            >
              <AmenityIcon type="outlets" size={16} /> Outlets
            </button>
            <button
              className={`filter-chip ${filters.isQuiet ? 'active' : ''}`}
              onClick={() => toggleFilter('isQuiet')}
            >
              <AmenityIcon type="noise" size={16} /> Quiet
            </button>
            <button
              className={`filter-chip ${filters.hasFood ? 'active' : ''}`}
              onClick={() => toggleFilter('hasFood')}
            >
              <AmenityIcon type="food" size={16} /> Food
            </button>
          </div>
        </div>
      </div>

      <div className={`spots-grid view-${viewMode}`}>
        {loading ? (
          <div style={{ color: 'var(--text-secondary)', padding: '20px', textAlign: 'center' }}>Loading spots...</div>
        ) : filteredSpots.length === 0 ? (
          <p className="spots-empty">No spots match your filters.</p>
        ) : (
          <>
            {filteredSpots.map((spot) => (
              <div key={spot.id} className="spot-card-wrapper">
                <SpotCard
                  spot={spot}
                  onClick={() => handleSpotClick(spot)}
                  verboseStatus={true}
                  showLiveStatus={true}
                  style={{ height: '100%' }}
                  disableSharedLayout={!sharedLayoutReady}
                />
              </div>
            ))}
            {/* Recommend a Spot Card - Always at the end */}
            <div className="spot-card-wrapper">
              <RecommendSpotCard onClick={() => setIsRecommendModalOpen(true)} />
            </div>
          </>
        )}
      </div>

      <RecommendSpotModal
        isOpen={isRecommendModalOpen}
        onClose={() => setIsRecommendModalOpen(false)}
      />
    </div >
  );
}