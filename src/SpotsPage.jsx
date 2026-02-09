// src/SpotsPage.jsx
import { useState, useMemo, useLayoutEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { studySpots } from './studySpotsData';
import { useSpotBrowser } from './context/SpotBrowserContext';
import { useFavorites } from './hooks/useFavorites';
import './Spots.css'; // Import the new CSS
import AmenityIcon from './components/AmenityIcon';

// --- Helper Components ---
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
  const {
    searchQuery, setSearchQuery,
    filters, setFilters,
    setLastClickedId,
    scrollPosition, setScrollPosition
  } = useSpotBrowser();
  const { favorites, toggleFavorite } = useFavorites();

  // Scroll Restoration
  useLayoutEffect(() => {
    const scrollContainer = document.getElementById('main-scroll-container');
    if (scrollContainer) {
      scrollContainer.scrollTop = scrollPosition;
    }
  }, [scrollPosition]);

  const handleSpotClick = (spot) => {
    const scrollContainer = document.getElementById('main-scroll-container');
    if (scrollContainer) {
      setScrollPosition(scrollContainer.scrollTop);
    }
    setLastClickedId(spot.id);
    navigate(`/spots/${spot.id}`);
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
  }, [searchQuery, filters]);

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
        <h2 className="spots-title">Explore Spots</h2>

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

      <div className="spots-grid">
        {filteredSpots.length === 0 ? (
          <p className="spots-empty">No spots match your filters.</p>
        ) : (
          filteredSpots.map((spot) => (
            <motion.div
              key={spot.id}
              className="spot-card"
              onClick={() => handleSpotClick(spot)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <motion.div
                layoutId={shouldReduceMotion ? undefined : `image-${spot.id}`}
                className="spot-card-image"
                style={{ backgroundImage: `url(${spot.imageUrl})` }}
              >
                <div className="spot-overlay" />
                {/* Top Right: Map Button */}
                <div style={{ position: 'absolute', top: '10px', right: '10px' }}>
                  <button
                    className="spot-map-btn"
                    onClick={(e) => handleShowOnMap(spot, e)}
                  >
                    <AmenityIcon type="map_pin" size={16} /> Map
                  </button>
                </div>

                {/* Bottom Left: Name + Favorite */}
                <div className="spot-name-container" style={{
                  position: 'absolute',
                  bottom: '10px',
                  left: '10px',
                  right: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <motion.span
                    layoutId={shouldReduceMotion ? undefined : `title-${spot.id}`}
                    className="spot-name-text"
                    style={{
                      color: 'white',
                      fontWeight: 'bold',
                      fontSize: '1.1rem',
                      textShadow: '0 2px 4px rgba(0,0,0,0.5)'
                    }}
                  >
                    {spot.nameShort || spot.name}
                  </motion.span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(spot.id);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '0',
                      display: 'flex',
                      alignItems: 'center',
                      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))'
                    }}
                  >
                    <AmenityIcon
                      type="heart"
                      size={22}
                      style={{
                        fill: favorites.includes(spot.id) ? '#ff4081' : 'none',
                        stroke: favorites.includes(spot.id) ? '#ff4081' : 'white',
                        strokeWidth: 2.5
                      }}
                    />
                  </button>
                </div>
              </motion.div>

              <div className="spot-card-content">
                <BusynessBar percentage={spot.averageBusyness} />

                <div className="spot-rating">
                  <span className="star-icon">★</span>
                  <span>{spot.rating}</span>
                  <span className="review-count">({spot.reviewCount})</span>
                </div>

                {/* Visual amenities icons for the card footer */}
                <div className="spot-amenities-list">
                  {spot.amenities?.hasWifi && <span title="WiFi" className="amenity-icon"><AmenityIcon type="wifi" size={18} /></span>}
                  {spot.amenities?.hasOutlets && <span title="Outlets" className="amenity-icon"><AmenityIcon type="outlets" size={18} /></span>}
                  {spot.amenities?.isQuiet && <span title="Quiet Area" className="amenity-icon"><AmenityIcon type="noise" size={18} /></span>}
                  {spot.amenities?.hasFood && <span title="Food Nearby" className="amenity-icon"><AmenityIcon type="food" size={18} /></span>}
                </div>
              </div>
            </motion.div>
          ))
        )
        }
      </div >
    </div >
  );
}