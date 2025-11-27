// src/SpotsPage.jsx
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { studySpots } from './studySpotsData';
import SpotFilters from './components/SpotFilters';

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
    <div style={styles.busynessContainer}>
      <div style={styles.busynessHeader}>
        <span style={styles.busynessLabel}>Average Busyness</span>
        <span style={{ ...styles.busynessPercentage, color: getBusynessColor(percentage) }}>
          {percentage}% · {getBusynessLabel(percentage)}
        </span>
      </div>
      <div style={styles.busynessBarTrack}>
        <div
          style={{
            ...styles.busynessBarFill,
            width: `${percentage}%`,
            backgroundColor: getBusynessColor(percentage),
          }}
        />
      </div>
    </div>
  );
};

const StarRating = ({ rating, reviewCount }) => {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

  return (
    <div style={styles.ratingContainer}>
      <div style={styles.starsContainer}>
        {[...Array(fullStars)].map((_, i) => (
          <span key={`full-${i}`} style={styles.starFull}>★</span>
        ))}
        {hasHalfStar && <span style={styles.starHalf}>★</span>}
        {[...Array(emptyStars)].map((_, i) => (
          <span key={`empty-${i}`} style={styles.starEmpty}>★</span>
        ))}
      </div>
      <div style={styles.ratingText}>
        <span style={styles.ratingValue}>{rating.toFixed(1)}</span>
        <span style={styles.reviewCount}>({reviewCount} reviews)</span>
      </div>
    </div>
  );
};

// --- Styles (Updated) ---
const styles = {
  container: {
    padding: '16px',
    marginBottom: '80px',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    color: '#333',
    maxWidth: '600px',
    margin: '0 auto',
  },
  title: {
    fontSize: '1.75rem',
    fontWeight: '700',
    marginBottom: '16px',
  },
  spotList: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '16px',
  },
  spotCard: {
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    border: '1px solid #eee',
    backgroundColor: 'white',
    cursor: 'pointer',
    transition: 'transform 0.2s, box-shadow 0.2s',
  },
  spotCardHover: {
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
  },
  imageContainer: {
    height: '180px',
    backgroundColor: '#e0e0e0',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    position: 'relative',
  },
  nameOverlay: {
    position: 'absolute',
    bottom: '8px',
    left: '8px',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    color: 'white',
    padding: '6px 10px',
    borderRadius: '6px',
    fontSize: '1.1rem',
    fontWeight: '600',
  },
  mapButton: {
    position: 'absolute',
    bottom: '8px',
    right: '8px',
    backgroundColor: '#007bff',
    color: 'white',
    padding: '6px 10px',
    borderRadius: '6px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.9rem',
    fontWeight: 'bold',
    transition: 'background-color 0.2s',
  },
  infoSection: {
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  // Busyness Bar Styles
  busynessContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  busynessHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  busynessLabel: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#374151',
  },
  busynessPercentage: {
    fontSize: '0.8rem',
    fontWeight: '700',
  },
  busynessBarTrack: {
    width: '100%',
    height: '8px',
    backgroundColor: '#e5e7eb',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  busynessBarFill: {
    height: '100%',
    borderRadius: '4px',
    transition: 'width 0.3s ease',
  },
  // Star Rating Styles
  ratingContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  starsContainer: {
    display: 'flex',
    gap: '2px',
    fontSize: '1.1rem',
  },
  starFull: {
    color: '#fbbf24',
  },
  starHalf: {
    background: 'linear-gradient(90deg, #fbbf24 50%, #d1d5db 50%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  starEmpty: {
    color: '#d1d5db',
  },
  ratingText: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.9rem',
  },
  ratingValue: {
    fontWeight: '700',
    color: '#111827',
  },
  reviewCount: {
    color: '#6b7280',
    fontSize: '0.85rem',
  },
};

export default function SpotsPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState({
    minRating: 0,
    maxDistance: 50,
    hasWifi: false,
    hasOutlets: false,
    isQuiet: false,
    hasFood: false,
  });

  // Filter and search the spots
  const filteredSpots = useMemo(() => {
    return studySpots.filter((spot) => {
      // Search filter
      if (
        searchQuery &&
        !spot.name.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }

      // Rating filter
      if (spot.rating < activeFilters.minRating) {
        return false;
      }

      // Distance filter - for now, we'll assume all spots are within range
      // In a real app, you'd calculate distance from user's location
      // if (spot.distance > activeFilters.maxDistance) {
      //   return false;
      // }

      // Amenities filters
      if (activeFilters.hasWifi && !spot.amenities?.hasWifi) return false;
      if (activeFilters.hasOutlets && !spot.amenities?.hasOutlets) return false;
      if (activeFilters.isQuiet && !spot.amenities?.isQuiet) return false;
      if (activeFilters.hasFood && !spot.amenities?.hasFood) return false;

      return true;
    });
  }, [searchQuery, activeFilters]);

  const handleShowOnMap = (spot, event) => {
    event.stopPropagation(); // Prevent card click from firing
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

  const handleCardClick = (spotId) => {
    navigate(`/spots/${spotId}`);
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
  };

  const handleFiltersChange = (filters) => {
    setActiveFilters(filters);
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Study Spots</h2>

      {/* Add the filter component */}
      <SpotFilters onSearch={handleSearch} onFiltersChange={handleFiltersChange} />

      {/* Display results count */}
      {filteredSpots.length < studySpots.length && (
        <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '12px' }}>
          Showing {filteredSpots.length} of {studySpots.length} spots
        </p>
      )}

      {/* Empty state */}
      {filteredSpots.length === 0 && (
        <p style={{ textAlign: 'center', color: '#666', padding: '20px 0' }}>
          No study spots match your filters. Try adjusting your search!
        </p>
      )}

      <div style={styles.spotList}>
        {filteredSpots.map((spot) => (
          <div
            key={spot.id}
            style={styles.spotCard}
            onClick={() => handleCardClick(spot.id)}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.12)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
            }}
          >
            <div
              style={{
                ...styles.imageContainer,
                backgroundImage: `url(${spot.imageUrl})`
              }}
            >
              <div style={styles.nameOverlay}>
                {spot.nameShort || spot.name}
              </div>

              <button
                onClick={(e) => handleShowOnMap(spot, e)}
                style={styles.mapButton}
              >
                Directions on Map
              </button>
            </div>

            {/* Info Section with Busyness and Rating */}
            <div style={styles.infoSection}>
              <BusynessBar percentage={spot.averageBusyness} />
              <StarRating rating={spot.rating} reviewCount={spot.reviewCount} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}