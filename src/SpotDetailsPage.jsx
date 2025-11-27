// src/SpotDetailsPage.jsx
import { useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { studySpots } from './studySpotsData'; // <-- Back to local import

const MAPTILER_KEY = "kFU6mZVWkRPSa2mW4N5l";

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
  header: {
    display: 'flex',
    alignItems: 'center',
    position: 'relative',
    marginBottom: '16px',
  },
  backButton: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '0 8px 0 0',
  },
  title: {
    fontSize: '1.75rem',
    fontWeight: '700',
    textAlign: 'center',
    flex: 1,
    margin: 0,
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
  sectionTitle: {
    fontSize: '1.5rem',
    fontWeight: '600',
    marginTop: '24px',
    marginBottom: '12px',
    textAlign: 'left',
  },
  placeholder: {
    fontSize: '1rem',
    color: '#666',
    textAlign: 'left',
  },
  infoContainer: {
    padding: '16px 0 8px 0',
    textAlign: 'left',
    lineHeight: '1.5',
    fontSize: '0.95rem',
    color: '#333',
  },
  infoText: {
    margin: '4px 0',
  }
};

export default function SpotDetailsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  
  const [address, setAddress] = useState("Loading address...");
  
  // --- REVERTED LOGIC: Find spot from local file ---
  // We parse 'id' to an integer because URL params are strings
  const spot = studySpots.find(s => s.id === parseInt(id));

  useEffect(() => {
    if (!spot) return;

    // Fetch the address using MapTiler (this is still fine to keep)
    const [lng, lat] = spot.coords;
    const addrUrl = `https://api.maptiler.com/geocoding/${lng},${lat}.json?key=${MAPTILER_KEY}`;
    
    const fetchAddress = async () => {
      try {
        const response = await fetch(addrUrl);
        if (!response.ok) throw new Error("Geocoding failed");
        
        const data = await response.json();
        const feature = data?.features?.[0];
        
        if (feature) {
          let formattedAddress = feature.place_name || "Address not found";
          const postcodeComponent = feature.context?.find(c => c.id.startsWith('postcode.'));
          const postcode = postcodeComponent ? postcodeComponent.text : '';

          if (postcode && !formattedAddress.includes(postcode)) {
            formattedAddress += `, ${postcode}`;
          }
          setAddress(formattedAddress.trim());
        } else {
          setAddress("Address not found");
        }
      } catch (error) {
        console.error("Error fetching address:", error);
        setAddress("Could not load address");
      }
    };

    fetchAddress();
    
  }, [spot]);

  
  if (!spot) {
    return (
      <div style={styles.container}>
        <button onClick={() => navigate('/spots')}>&larr; Back</button>
        <h2 style={{ marginTop: '20px', textAlign: 'center' }}>Spot not found</h2>
      </div>
    );
  }
  
  const handleShowOnMap = (spot) => {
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
    <div style={styles.container}>
      {/* --- HEADER --- */}
      <div style={styles.header}>
        <button 
          onClick={() => navigate('/spots')} 
          style={styles.backButton}
          aria-label="Back to spots"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M15.41 7.41L14 6L8 12L14 18L15.41 16.59L10.83 12L15.41 7.41Z" fill="#333"/>
          </svg>
        </button>
        <h2 style={styles.title}>{spot.name}</h2>
      </div>

      {/* --- SPOT CARD (Image) --- */}
      <div style={styles.spotCard}>
        <div 
          style={{
            ...styles.imageContainer,
            // Local data uses 'imageUrl'
            backgroundImage: `url(${spot.imageUrl})`
          }}
        >
          <div style={styles.nameOverlay}>
            {spot.name}
          </div>
          
          <button 
            onClick={() => handleShowOnMap(spot)} 
            style={styles.mapButton}
          >
            Directions on Map
          </button>
        </div>
      </div>

      {/* --- INFO SECTION --- */}
      <div style={styles.infoContainer}>
        <p style={styles.infoText}>
          <strong>Address:</strong> {address}
        </p>
        <p style={styles.infoText}>
          {/* Note: studySpotsData doesn't typically have avg_rating yet, so we leave it blank or mock it */}
          <strong>Avg. Rating:</strong> {spot.avg_rating || ""} {spot.total_reviews ? `(${spot.total_reviews} reviews)` : ""}
        </p>
      </div>

      {/* --- PLACEHOLDERS --- */}
      <h3 style={styles.sectionTitle}>Available Rooms</h3>
      <p style={styles.placeholder}>Room details will be available here soon.</p>

      <h3 style={styles.sectionTitle}>User Reviews</h3>
      <p style={styles.placeholder}>User reviews will be displayed here.</p>

      <h3 style={styles.sectionTitle}>Photo Gallery</h3>
      <p style={styles.placeholder}>A gallery of photos will be added here.</p>
    </div>
  );
}