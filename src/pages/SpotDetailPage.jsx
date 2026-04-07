// src/SpotDetailPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSpotDetails } from '../features/spots/services/spotsService';
import { getAppClientIdSync } from '../services/authService';
import { BusynessIndicator as RealTimeBusynessIndicator } from '../features/maps/components/BusynessIndicator';
import { CheckInForm } from '../features/maps/components/CheckInForm';
import { useCheckIns } from '../features/maps/hooks/useCheckIns';
import { useBusynessTimer } from '../features/maps/hooks/useBusynessTimer';
import { useFavorites } from '../features/spots/hooks/useFavorites';
import AmenityIcon from '../features/spots/components/AmenityIcon';
import AuthRequiredModal from '../components/AuthRequiredModal';
import { List, LayoutGrid, Grid3X3, Component } from 'lucide-react';
import '../features/spots/Spots.css'; 
import '../features/feed/CreatePost.css';

// ... (Metric Components remain the same) ...

// ============================================================================
// METRIC DISPLAY COMPONENTS
// ============================================================================

const OutletIndicator = ({ percentage }) => {
  const getColor = (pct) => {
    if (pct >= 80) return '#22c55e';
    if (pct >= 50) return '#eab308';
    return '#ef4444';
  };

  return (
    <div style={styles.metricBox}>
      <div style={styles.metricIcon}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22v-5" /><path d="M9 8V2" /><path d="M15 8V2" /><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" /></svg>
      </div>
      <div style={styles.metricContent}>
        <div style={styles.metricLabel}>Outlets</div>
        <div style={styles.metricBarContainer}>
          <div style={{
            ...styles.metricBar,
            width: `${percentage}%`,
            backgroundColor: getColor(percentage)
          }} />
        </div>
        <div style={styles.metricValue}>{percentage}% of seats</div>
      </div>
    </div>
  );
};

const NoiseLevelIndicator = ({ level }) => {
  const labels = ['Silent', 'Very Quiet', 'Moderate', 'Conversational', 'Loud'];
  const colors = ['#22c55e', '#86efac', '#eab308', '#f59e0b', '#ef4444'];

  return (
    <div style={styles.metricBox}>
      <div style={styles.metricIcon}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /><path d="M19.07 4.93a10 10 0 0 1 0 14.14" /></svg>
      </div>
      <div style={styles.metricContent}>
        <div style={styles.metricLabel}>Noise Level</div>
        <div style={styles.noiseDots}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              style={{
                ...styles.noiseDot,
                backgroundColor: i <= level ? colors[level - 1] : '#e5e7eb'
              }}
            />
          ))}
        </div>
        <div style={styles.metricValue}>{labels[level - 1]}</div>
      </div>
    </div>
  );
};

const LightingIndicator = ({ rating }) => {
  const getColor = (val) => {
    if (val >= 4) return '#22c55e';
    if (val >= 3) return '#eab308';
    return '#ef4444';
  };

  return (
    <div style={styles.metricBox}>
      <div style={styles.metricIcon}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.9 1.2 1.5 1.5 2.5" /><path d="M9 18h6" /><path d="M10 22h4" /></svg>
      </div>
      <div style={styles.metricContent}>
        <div style={styles.metricLabel}>Lighting</div>
        <div style={styles.ratingStars}>
          {[1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              style={{
                ...styles.ratingStar,
                color: i <= Math.floor(rating) ? '#fbbf24' : '#d1d5db'
              }}
            >
              ★
            </span>
          ))}
        </div>
        <div style={{ ...styles.metricValue, color: getColor(rating) }}>
          {rating.toFixed(1)} / 5.0
        </div>
      </div>
    </div>
  );
};

const WiFiIndicator = ({ speed }) => {
  const getSignalBars = (spd) => Math.ceil(spd);
  const bars = getSignalBars(speed);

  return (
    <div style={styles.metricBox}>
      <div style={styles.metricIcon}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13a10 10 0 0 1 14 0" /><path d="M8.5 16.5a5 5 0 0 1 7 0" /><path d="M2 8.82a15 15 0 0 1 20 0" /><line x1="12" y1="20" x2="12.01" y2="20" /></svg>
      </div>
      <div style={styles.metricContent}>
        <div style={styles.metricLabel}>WiFi Speed</div>
        <div style={styles.wifiBars}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              style={{
                ...styles.wifiBar,
                height: `${i * 20}%`,
                backgroundColor: i <= bars ? '#22c55e' : '#e5e7eb'
              }}
            />
          ))}
        </div>
        <div style={styles.metricValue}>{speed.toFixed(1)} / 5.0</div>
      </div>
    </div>
  );
};

const OccupancyIndicator = ({ current, capacity }) => {
  const percentage = Math.round((current / capacity) * 100);
  const getColor = (pct) => {
    if (pct >= 80) return '#ef4444';
    if (pct >= 60) return '#f59e0b';
    if (pct >= 40) return '#eab308';
    return '#22c55e';
  };

  return (
    <div style={styles.metricBox}>
      <div style={styles.metricIcon}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
      </div>
      <div style={styles.metricContent}>
        <div style={styles.metricLabel}>Estimated Capacity</div>
        <div style={styles.metricBarContainer}>
          <div style={{
            ...styles.metricBar,
            width: `${percentage}%`,
            backgroundColor: getColor(percentage)
          }} />
        </div>
        <div style={styles.metricValue}>
          {current} / {capacity} ({percentage}% full)
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// REVIEW COMPONENT
// ============================================================================

const ReviewCard = ({ review }) => {
  return (
    <div style={styles.reviewCard}>
      <div style={styles.reviewHeader}>
        <div>
          <div style={styles.reviewAuthor}>{review.author || 'Anonymous'}</div>
          {/* Handle date format if string or Date object */}
          <div style={styles.reviewDate}>{review.created_at ? new Date(review.created_at).toLocaleDateString() : 'Recent'}</div>
        </div>
        <div style={styles.reviewRating}>
          {/* Average rating logic if separated? Or just show general stars. Assuming review.rating_outlets etc exist, or a mapped 'rating' */}
          {[...Array(5)].map((_, i) => (
            <span
              key={i}
              style={{
                color: i < (review.rating_outlets || 5) ? '#fbbf24' : '#d1d5db',
                fontSize: '1rem'
              }}
            >
              ★
            </span>
          ))}
        </div>
      </div>
      <div style={styles.reviewComment}>{review.text}</div>
    </div>
  );
};

// ============================================================================
// IMAGE GALLERY COMPONENT
// ============================================================================

const ImageGallery = ({ images }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div style={styles.imagePlaceholder}>
        <span style={{ fontSize: '3rem', opacity: 0.3 }}>📷</span>
      </div>
    );
  }

  return (
    <div style={styles.imageGalleryContainer}>
      <div
        style={{
          ...styles.galleryImage,
          backgroundImage: `url(${images[currentIndex]})`
        }}
      />
      {images.length > 1 && (
        <>
          <div style={styles.imageCounter}>
            {currentIndex + 1} / {images.length}
          </div>
          <div style={styles.galleryControls}>
            <button
              onClick={() => setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1))}
              style={styles.galleryButton}
            >
              ‹
            </button>
            <button
              onClick={() => setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1))}
              style={styles.galleryButton}
            >
              ›
            </button>
          </div>
        </>
      )}
    </div>
  );
};

// ============================================================================
// INDIVIDUAL SPOT CARD COMPONENT
// ============================================================================

const SpotCard = ({ spot, buildingId, viewMode }) => {
  const [showCheckInForm, setShowCheckInForm] = useState(false);

  // Extract numeric spot ID from the string ID (e.g., "hbl-1f-1" -> 1)
  // Or use building ID as the spot ID for now
  // In the NEW DB schema, buildingId is spot_id. The "room" has its own ID.
  // The check-in system currently works on building ID (spot_id) or room ID?
  // Let's assume buildingId for now until check-in is refactored for rooms.
  const spotId = buildingId;
  // TODO: Update check-ins to support room-level granularity if needed

  // Get user ID from localStorage (anonymous client UUID)
  const userId = getAppClientIdSync();

  // Use the hooks to get real-time busyness data
  const { checkIns, busynessLevel, loading, submitCheckIn, getUserCheckIn, lastUpdated } = useCheckIns(spotId);
  const { formatTimeRemaining, getNextExpiry } = useBusynessTimer(checkIns);

  const nextExpiry = getNextExpiry();

  // Get user's existing check-in
  const [userCheckIn, setUserCheckIn] = useState(null);

  useEffect(() => {
    if (userId) {
      getUserCheckIn(spotId, userId).then(setUserCheckIn);
    }
  }, [spotId, userId, getUserCheckIn]);

  const handleCheckInSubmit = async (checkInData) => {
    const result = await submitCheckIn(checkInData);
    if (result.success && userId) {
      // Refresh user's check-in
      const updated = await getUserCheckIn(spotId, userId);
      setUserCheckIn(updated);
    }
    return result;
  };

  return (
    <div className="spot-card" style={{ ...styles.spotCard, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="spot-card-hero" style={styles.imageGalleryContainer}>
        <ImageGallery images={spot.images} />
      </div>

      <div className="spot-card-content" style={{ ...styles.spotContent, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <h3 className="spot-card-title" style={styles.spotName}>{spot.name}</h3>
        
        {viewMode === 'list' ? (
          <>
            <p className="spot-card-description" style={styles.spotDescription}>{spot.description}</p>
            <div className="spot-card-details-full">
              {/* Amenities */}
              <div className="spot-card-amenities" style={styles.amenitiesContainer}>
                {spot.amenities.map((amenity, index) => (
                  <span key={index} className="amenity-tag" style={styles.amenityTag}>
                    {amenity}
                  </span>
                ))}
              </div>

              {/* Real-Time Busyness Section */}
              <div style={{ marginBottom: '20px' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '12px'
                }}>
                  <h4 style={{
                    fontSize: '1.1rem',
                    fontWeight: '700',
                    margin: 0,
                    color: 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    Live Busyness
                    {spot.currentStatus && spot.currentStatus !== 'Unknown' && (
                      <span style={{
                        backgroundColor: spot.currentStatus === 'Free' ? '#4caf50' : spot.currentStatus === 'Busy' ? '#f44336' : '#ff9800',
                        color: 'white',
                        fontSize: '0.7rem',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        fontWeight: '700',
                        textTransform: 'uppercase'
                      }}>
                        {spot.currentStatus}
                      </span>
                    )}
                  </h4>
                  <button
                    onClick={() => setShowCheckInForm(!showCheckInForm)}
                    className="check-in-btn"
                    style={{
                      padding: '8px 16px',
                      fontSize: '0.85rem',
                      fontWeight: '600',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: showCheckInForm ? '#6b7280' : '#007bff',
                      color: 'white',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {showCheckInForm ? 'Cancel' : '+ Check In'}
                  </button>
                </div>

                {showCheckInForm ? (
                  <CheckInForm
                    spotId={spotId}
                    roomId={spot.id} 
                    spotName={spot.name}
                    userId={userId}
                    onSubmit={handleCheckInSubmit}
                    onCancel={() => setShowCheckInForm(false)}
                    existingCheckIn={userCheckIn}
                  />
                ) : (
                  <RealTimeBusynessIndicator
                    busynessLevel={busynessLevel}
                    activeCount={checkIns?.length || 0}
                    lastUpdated={lastUpdated}
                    timeRemaining={nextExpiry?.formatted}
                    isExpiringSoon={nextExpiry?.isExpiringSoon}
                    showDetails={true}
                  />
                )}
              </div>

              {/* Metrics Grid */}
              <div style={styles.metricsGrid}>
                <OccupancyIndicator current={spot.currentOccupancy} capacity={spot.capacity} />
                <OutletIndicator percentage={spot.outlets} />
                <NoiseLevelIndicator level={spot.noiseLevel} />
                <LightingIndicator rating={spot.lighting} />
                <WiFiIndicator speed={spot.wifiSpeed} />
              </div>

              {/* Reviews Section */}
              {spot.reviews && spot.reviews.length > 0 && (
                <div style={styles.reviewsSection}>
                  <h4 style={styles.reviewsTitle}>
                    Reviews ({spot.reviews.length})
                  </h4>
                  <div style={styles.reviewsList}>
                    {spot.reviews.map((review) => (
                      <ReviewCard key={review.id} review={review} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================

export default function SpotDetailPage() {
  const { buildingId } = useParams();
  const navigate = useNavigate();
  const [selectedFloor, setSelectedFloor] = useState(0);

  // State for dynamic data
  const [building, setBuilding] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Favorites
  const { favorites, toggleFavorite, isAuthed } = useFavorites();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('spotDetailViewMode') || 'list';
  });

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    localStorage.setItem('spotDetailViewMode', mode);
  };

  useEffect(() => {
    async function loadBuildingDetails() {
      try {
        setLoading(true);
        const data = await getSpotDetails(buildingId);
        setBuilding(data);
      } catch (err) {
        console.error("Failed to load building details:", err);
        setError(err);
      } finally {
        setLoading(false);
      }
    }

    if (buildingId) {
      loadBuildingDetails();
    }
  }, [buildingId]);

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={{ textAlign: 'center', padding: '40px' }}>Loading building details...</div>
      </div>
    );
  }

  if (error || !building) {
    return (
      <div style={styles.container}>
        <div style={styles.errorMessage}>Building not found or error loading data.</div>
        <button onClick={() => navigate('/spots')} style={{ ...styles.backButton, display: 'block', margin: '20px auto' }}>
          Back to Spots
        </button>
      </div>
    );
  }

  // Ensure selected floor exists (fallback to 0)
  const floorIndex = (selectedFloor < building.floors.length) ? selectedFloor : 0;
  const currentFloor = building.floors[floorIndex];
  const buildingIdInt = parseInt(buildingId);

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button onClick={() => navigate('/spots')} style={styles.backButton}>
            ‹ Back
          </button>
          <button
            onClick={() => {
              if (!isAuthed) {
                setShowAuthModal(true);
              } else {
                toggleFavorite(buildingIdInt);
              }
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              padding: '8px'
            }}
          >
            <AmenityIcon
              type="heart"
              size={28}
              style={{
                fill: favorites.includes(buildingIdInt) ? '#ff4081' : 'none',
                stroke: favorites.includes(buildingIdInt) ? '#ff4081' : '#111827',
                strokeWidth: 2
              }}
            />
          </button>
        </div>
        <h1 style={styles.buildingTitle}>{building.name}</h1>
      </div>

      <AuthRequiredModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        message="Sign in to favorite spots."
      />

      {/* Floor Navigation & View Toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
        {building.floors.length > 1 && (
          <div style={{ ...styles.floorNav, marginBottom: 0 }}>
            {building.floors.map((floor, index) => (
              <button
                key={index}
                onClick={() => setSelectedFloor(index)}
                style={{
                  ...styles.floorButton,
                  ...(selectedFloor === index ? styles.floorButtonActive : {})
                }}
              >
                {floor.floorName}
              </button>
            ))}
          </div>
        )}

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
            style={{ display: 'flex' }}
          >
            <Grid3X3 size={18} />
          </button>
        </div>
      </div>

      {/* Spots List - STRICT GRID - NO FLEX - NO HORIZONTAL SCROLL */}
      <div 
        className={`spots-grid view-${viewMode} spots-grid--rooms`} 
        style={{ 
          display: 'grid', 
          width: '100%', 
          gridTemplateColumns: viewMode === 'list' ? '1fr' : 
                               viewMode === 'grid' ? 'repeat(auto-fill, minmax(280px, 1fr))' : 
                               'repeat(auto-fill, minmax(180px, 1fr))',
          gap: '20px'
        }}
      >
        {currentFloor && currentFloor.spots.map((spot) => (
          <div key={spot.id} className="spot-card-wrapper" style={{ display: 'block', minWidth: 0 }}>
            <SpotCard spot={spot} buildingId={parseInt(buildingId)} viewMode={viewMode} />
          </div>
        ))}
        {(!currentFloor || currentFloor.spots.length === 0) && (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)', gridColumn: '1/-1' }}>
            No spots listed for this floor.
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = {
  container: {
    padding: '16px',
    paddingBottom: '80px',
    maxWidth: '800px',
    margin: '0 auto',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  header: {
    marginBottom: '20px',
    position: 'sticky',
    top: 0,
    backgroundColor: 'white',
    zIndex: 100,
    paddingTop: '8px',
    paddingBottom: '12px',
    borderBottom: '2px solid #e5e7eb',
  },
  backButton: {
    background: 'none',
    border: 'none',
    fontSize: '1.5rem',
    cursor: 'pointer',
    padding: '4px 8px',
    color: '#007bff',
    fontWeight: '600',
  },
  buildingTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    margin: '8px 0 0 0',
    color: '#111827',
  },
  floorNav: {
    display: 'flex',
    gap: '8px',
    marginBottom: '20px',
    overflowX: 'auto',
    paddingBottom: '8px',
  },
  floorButton: {
    padding: '10px 20px',
    borderRadius: '8px',
    border: '2px solid #e5e7eb',
    backgroundColor: 'white',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '0.9rem',
    whiteSpace: 'nowrap',
    transition: 'all 0.2s',
  },
  floorButtonActive: {
    backgroundColor: '#007bff',
    color: 'white',
    borderColor: '#007bff',
  },
  spotsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  spotCard: {
    backgroundColor: 'white',
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    border: '1px solid #e5e7eb',
  },
  imageGalleryContainer: {
    position: 'relative',
    height: '250px',
    backgroundColor: '#f3f4f6',
  },
  galleryImage: {
    width: '100%',
    height: '100%',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
  },
  imageCounter: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    color: 'white',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '0.85rem',
    fontWeight: '600',
  },
  galleryControls: {
    position: 'absolute',
    bottom: '12px',
    left: '50%',
    transform: 'translateX(-50%)',
    display: 'flex',
    gap: '8px',
  },
  galleryButton: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    color: 'white',
    border: 'none',
    fontSize: '1.5rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
  },
  spotContent: {
    padding: '20px',
  },
  spotName: {
    fontSize: '1.4rem',
    fontWeight: '700',
    margin: '0 0 8px 0',
    color: '#111827',
  },
  spotDescription: {
    fontSize: '0.95rem',
    color: '#6b7280',
    margin: '0 0 16px 0',
    lineHeight: '1.5',
  },
  amenitiesContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '20px',
  },
  amenityTag: {
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    padding: '6px 12px',
    borderRadius: '6px',
    fontSize: '0.85rem',
    fontWeight: '600',
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
    gap: '12px',
    marginBottom: '20px',
  },
  metricBox: {
    display: 'flex',
    gap: '12px',
    padding: '16px',
    backgroundColor: '#f9fafb',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
  },
  metricIcon: {
    fontSize: '1.8rem',
    flexShrink: 0,
  },
  metricContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  metricLabel: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#374151',
  },
  metricBarContainer: {
    width: '100%',
    height: '8px',
    backgroundColor: '#e5e7eb',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  metricBar: {
    height: '100%',
    borderRadius: '4px',
    transition: 'width 0.3s ease',
  },
  metricValue: {
    fontSize: '0.8rem',
    color: '#6b7280',
    fontWeight: '500',
  },
  noiseDots: {
    display: 'flex',
    gap: '6px',
  },
  noiseDot: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    transition: 'background-color 0.3s',
  },
  ratingStars: {
    display: 'flex',
    gap: '2px',
  },
  ratingStar: {
    fontSize: '1.1rem',
  },
  wifiBars: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '4px',
    height: '30px',
  },
  wifiBar: {
    width: '8px',
    backgroundColor: '#22c55e',
    borderRadius: '2px',
    transition: 'background-color 0.3s',
  },
  reviewsSection: {
    marginTop: '24px',
    paddingTop: '24px',
    borderTop: '2px solid #e5e7eb',
  },
  reviewsTitle: {
    fontSize: '1.2rem',
    fontWeight: '700',
    margin: '0 0 16px 0',
    color: '#111827',
  },
  reviewsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  reviewCard: {
    padding: '16px',
    backgroundColor: '#f9fafb',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
  },
  reviewHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '12px',
  },
  reviewAuthor: {
    fontWeight: '600',
    color: '#111827',
    fontSize: '0.95rem',
  },
  reviewDate: {
    fontSize: '0.8rem',
    color: '#9ca3af',
    marginTop: '2px',
  },
  reviewRating: {
    display: 'flex',
    gap: '2px',
  },
  reviewComment: {
    fontSize: '0.9rem',
    color: '#4b5563',
    lineHeight: '1.6',
  },
  errorMessage: {
    textAlign: 'center',
    padding: '40px',
    fontSize: '1.2rem',
    color: '#6b7280',
  },
};
