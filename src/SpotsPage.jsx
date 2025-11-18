// src/SpotsPage.jsx
import { useNavigate } from 'react-router-dom';
// --- 1. REMOVED local data import ---
// import { studySpots } from './studySpotsData';

// --- 2. ADDED new imports ---
import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

// --- Styles (Updated) ---
const styles = {
  // ... (Your styles object is unchanged) ...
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

  // --- 3. ADDED state for data, loading, and errors ---
  const [spots, setSpots] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- 4. ADDED useEffect to fetch data from Supabase ---
  useEffect(() => {
    const fetchSpots = async () => {
      setIsLoading(true);
      
      // Query your 'spots' table
      const { data, error } = await supabase
        .from('spots')
        .select('*') // Get all columns
        .order('spot_id', { ascending: true }); // Order by ID 1, 2, 3...

      if (error) {
        console.error('Error fetching spots:', error);
        setError(error.message);
      } else {
        setSpots(data);
      }
      setIsLoading(false);
    };

    fetchSpots();
  }, []); // Empty array [] means this runs once when the component mounts

  // --- 5. UPDATED handleShowOnMap ---
  const handleShowOnMap = (e, spot) => {
    e.stopPropagation(); // Stop the card click from firing
    
    // Create the 'coords' array from the Supabase data
    const coords = [spot.longitude, spot.latitude]; 

    navigate('/', { 
      state: { 
        spotToFind: {
          name: spot.name,
          coords: coords // Use the new coords array
        },
        id: Date.now() 
      } 
    });
  };

  // --- 6. UPDATED handleCardClick ---
  const handleCardClick = (spot) => {
    // Instead of checking IDs manually, just go to the dynamic route!
    navigate(`/spots/${spot.spot_id}`);
  };

  // --- 7. ADDED loading and error handling to return ---
  if (isLoading) {
    return <div style={styles.container}>Loading study spots...</div>;
  }

  if (error) {
    return <div style={styles.container}>Error: {error}</div>;
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Study Spots</h2>
      <div style={styles.spotList}>
        {/* --- 8. UPDATED map to use 'spots' state --- */}
        {spots.map((spot) => (
          <div 
            key={spot.spot_id} // Use spot_id
            style={styles.spotCard} 
            onClick={() => handleCardClick(spot)}
          >
            <div 
              style={{
                ...styles.imageContainer,
                backgroundImage: `url(${spot.image_url})` // Use image_url
              }}
            >
              <div style={styles.nameOverlay}>
                {spot.name} {/* Removed nameShort */}
              </div>
              
              <button 
                // This onClick now correctly passes the event and the spot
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