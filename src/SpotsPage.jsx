// src/SpotsPage.jsx
import { useNavigate } from 'react-router-dom';
import { studySpots } from './studySpotsData';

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
  spotCard: { // Simplified this style
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    border: '1px solid #eee',
  },
  imageContainer: {
    height: '180px', // Made it a bit taller
    backgroundColor: '#e0e0e0',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    position: 'relative', // This is crucial for positioning children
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
  // cardContent: (This style is no longer needed)
  mapButton: { // This style is completely new
    position: 'absolute',
    bottom: '8px',
    right: '8px',
    backgroundColor: '#007bff',
    color: 'white',
    padding: '6px 10px', // Made padding smaller
    borderRadius: '6px', // Matched the name overlay
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.9rem', // Made font smaller
    fontWeight: 'bold',
  },
};

export default function SpotsPage() {
  const navigate = useNavigate();

  const handleShowOnMap = (spot) => {
    navigate('/', { 
      state: { 
        spotToFind: {
          name: spot.name,
          coords: spot.coords
        },
        // ADD THIS: This makes the state object unique every time
        id: Date.now() 
      } 
    });
  };


  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Study Spots</h2>
      <div style={styles.spotList}>
        {studySpots.map((spot) => (
          // --- JSX MODIFIED ---
          <div key={spot.id} style={styles.spotCard}>
            <div 
              style={{
                ...styles.imageContainer,
                backgroundImage: `url(${spot.imageUrl})`
              }}
            >
              <div style={styles.nameOverlay}>
                {spot.nameShort || spot.name}
              </div>
              
              {/* The button is now inside the image container */}
              <button 
                onClick={() => handleShowOnMap(spot)} 
                style={styles.mapButton}
              >
                Show on Map
              </button>
            </div>
            {/* The old cardContent div is removed */}
          </div>
          // --- END JSX MODIFICATION ---
        ))}
      </div>
    </div>
  );
}