// src/SpotDetailPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { buildingDetails } from './detailedSpotsData';
import { BusynessIndicator as RealTimeBusynessIndicator } from './components/BusynessIndicator';
import { CheckInForm } from './components/CheckInForm';
import { useCheckIns } from './hooks/useCheckIns';
import { useBusynessTimer } from './hooks/useBusynessTimer';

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
      <div style={styles.metricIcon}>🔌</div>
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
      <div style={styles.metricIcon}>🔊</div>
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
      <div style={styles.metricIcon}>💡</div>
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
      <div style={styles.metricIcon}>📶</div>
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
      <div style={styles.metricIcon}>👥</div>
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
          <div style={styles.reviewAuthor}>{review.author}</div>
          <div style={styles.reviewDate}>{new Date(review.date).toLocaleDateString()}</div>
        </div>
        <div style={styles.reviewRating}>
          {[...Array(5)].map((_, i) => (
            <span
              key={i}
              style={{
                color: i < review.rating ? '#fbbf24' : '#d1d5db',
                fontSize: '1rem'
              }}
            >
              ★
            </span>
          ))}
        </div>
      </div>
      <div style={styles.reviewComment}>{review.comment}</div>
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

const SpotCard = ({ spot, buildingId }) => {
  const [showCheckInForm, setShowCheckInForm] = useState(false);

  // Extract numeric spot ID from the string ID (e.g., "hbl-1f-1" -> 1)
  // Or use building ID as the spot ID for now
  const spotId = buildingId;

  // Get user ID from localStorage (anonymous client UUID)
  const userId = localStorage.getItem('anon_client_uuid');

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
    <div style={styles.spotCard}>
      <ImageGallery images={spot.images} />

      <div style={styles.spotContent}>
        <h3 style={styles.spotName}>{spot.name}</h3>
        <p style={styles.spotDescription}>{spot.description}</p>

        {/* Amenities */}
        <div style={styles.amenitiesContainer}>
          {spot.amenities.map((amenity, index) => (
            <span key={index} style={styles.amenityTag}>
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
              color: '#111827'
            }}>
              Real-Time Busyness
            </h4>
            <button
              onClick={() => setShowCheckInForm(!showCheckInForm)}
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

  const building = buildingDetails[parseInt(buildingId)];

  if (!building) {
    return (
      <div style={styles.container}>
        <div style={styles.errorMessage}>Building not found</div>
      </div>
    );
  }

  const currentFloor = building.floors[selectedFloor];

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <button onClick={() => navigate('/spots')} style={styles.backButton}>
          ‹ Back
        </button>
        <h1 style={styles.buildingTitle}>{building.name}</h1>
      </div>

      {/* Floor Navigation */}
      {building.floors.length > 1 && (
        <div style={styles.floorNav}>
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

      {/* Spots List */}
      <div style={styles.spotsList}>
        {currentFloor.spots.map((spot) => (
          <SpotCard key={spot.id} spot={spot} buildingId={parseInt(buildingId)} />
        ))}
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
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '12px',
    marginBottom: '24px',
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
