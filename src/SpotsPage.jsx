// src/SpotsPage.jsx
import { useNavigate } from 'react-router-dom';
import { studySpots } from './studySpotsData'; // <-- Back to local import

// --- Styles (Unchanged) ---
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
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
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
  },
};

export default function SpotsPage() {
  const navigate = useNavigate();

  const handleShowOnMap = (e, spot) => {
    e.stopPropagation(); 
    
    // Local data uses 'coords' array directly [-72..., 41...]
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

  const handleCardClick = (spot) => {
    // Use standard 'id' from the local JS file
    navigate(`/spots/${spot.id}`);
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Study Spots</h2>
      <div style={styles.spotList}>
        {/* Map directly over the imported array */}
        {studySpots.map((spot) => (
          <div 
            key={spot.id} 
            style={styles.spotCard} 
            onClick={() => handleCardClick(spot)}
          >
            <div 
              style={{
                ...styles.imageContainer,
                // Use 'imageUrl' (camelCase) from local data
                backgroundImage: `url(${spot.imageUrl})` 
              }}
            >
              <div style={styles.nameOverlay}>
                {spot.name}
              </div>
              
              <button 
                onClick={(e) => handleShowOnMap(e, spot)} 
                style={styles.mapButton}
              >
                Directions on Map
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}