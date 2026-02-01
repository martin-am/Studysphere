// src/SpotsPage.jsx
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { studySpots } from './studySpotsData';
import './Spots.css'; // Import the new CSS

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
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    hasWifi: false,
    hasOutlets: false,
    isQuiet: false,
    hasFood: false,
  });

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
              📶 WiFi
            </button>
            <button
              className={`filter-chip ${filters.hasOutlets ? 'active' : ''}`}
              onClick={() => toggleFilter('hasOutlets')}
            >
              🔌 Outlets
            </button>
            <button
              className={`filter-chip ${filters.isQuiet ? 'active' : ''}`}
              onClick={() => toggleFilter('isQuiet')}
            >
              🤫 Quiet
            </button>
            <button
              className={`filter-chip ${filters.hasFood ? 'active' : ''}`}
              onClick={() => toggleFilter('hasFood')}
            >
              ☕ Food
            </button>
          </div>
        </div>
      </div>

      <div className="spots-grid">
        {filteredSpots.length === 0 ? (
          <p className="spots-empty">No spots match your filters.</p>
        ) : (
          filteredSpots.map((spot) => (
            <div
              key={spot.id}
              className="spot-card"
              onClick={() => navigate(`/spots/${spot.id}`)}
            >
              <div
                className="spot-card-image"
                style={{ backgroundImage: `url(${spot.imageUrl})` }}
              >
                <div className="spot-overlay" />
                <span className="spot-name">{spot.nameShort || spot.name}</span>
                <button
                  className="spot-map-btn"
                  onClick={(e) => handleShowOnMap(spot, e)}
                >
                  📍 Map
                </button>
              </div>

              <div className="spot-card-content">
                <BusynessBar percentage={spot.averageBusyness} />

                <div className="spot-rating">
                  <span className="star-icon">★</span>
                  <span>{spot.rating}</span>
                  <span className="review-count">({spot.reviewCount})</span>
                </div>

                {/* Visual amenities icons for the card footer */}
                <div className="spot-amenities-list">
                  {spot.amenities?.hasWifi && <span title="WiFi" className="amenity-icon">📶</span>}
                  {spot.amenities?.hasOutlets && <span title="Outlets" className="amenity-icon">🔌</span>}
                  {spot.amenities?.isQuiet && <span title="Quiet Area" className="amenity-icon">🤫</span>}
                  {spot.amenities?.hasFood && <span title="Food Nearby" className="amenity-icon">☕</span>}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}