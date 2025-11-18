// src/SpotDetailsPage.jsx
import { useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

const MAPTILER_KEY = "kFU6mZVWkRPSa2mW4N5l";

// --- Styles (Same as before) ---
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
  const { id } = useParams(); // <-- Get the ID from the URL (e.g., "1", "6")
  
  const [address, setAddress] = useState("Loading address...");
  const [spot, setSpot] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSpotData = async () => {
      setIsLoading(true);
      
      // 1. Fetch the spot data from Supabase using the ID from params
      const { data: spotData, error: spotError } = await supabase
        .from('spots')
        .select('*')
        .eq('spot_id', id) // Use the dynamic ID
        .single();

      if (spotError) {
        console.error("Error fetching spot data:", spotError);
        setError("Spot not found");
        setIsLoading(false);
        return;
      }

      setSpot(spotData);

      // 2. Fetch the geocoded address
      const { longitude, latitude } = spotData;
      const addrUrl = `https://api.maptiler.com/geocoding/${longitude},${latitude}.json?key=${MAPTILER_KEY}`;
      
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
      
      setIsLoading(false);
    };

    if (id) {
        fetchSpotData();
    }
    
  }, [id]); // Run whenever the ID changes

  
  if (isLoading) {
    return (
        <div style={styles.container}>
            <button onClick={() => navigate('/spots')}>&larr; Back</button>
            <div style={{ marginTop: '20px', textAlign: 'center' }}>Loading...</div>
        </div>
    );
  }
  
  if (error || !spot) {
    return (
      <div style={styles.container}>
        <button onClick={() => navigate('/spots')}>&larr; Back</button>
        <h2 style={{ marginTop: '20px', textAlign: 'center' }}>Spot not found</h2>
      </div>
    );
  }
  
  const handleShowOnMap = (spot) => {
    const coords = [spot.longitude, spot.latitude]; 

    navigate('/', { 
      state: { 
        spotToFind: {
          name: spot.name,
          coords: coords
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
            backgroundImage: `url(${spot.image_url})`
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
          <strong>Avg. Rating:</strong> {spot.avg_rating} ({spot.total_reviews} reviews)
        </p>
      </div>

      {/* --- PLACEHOLDER SECTIONS --- */}
      <h3 style={styles.sectionTitle}>Available Rooms</h3>
      <p style={styles.placeholder}>Room details will be available here soon.</p>

      <h3 style={styles.sectionTitle}>User Reviews</h3>
      <p style={styles.placeholder}>User reviews will be displayed here.</p>

      <h3 style={styles.sectionTitle}>Photo Gallery</h3>
      <p style={styles.placeholder}>A gallery of photos will be added here.</p>
    </div>
  );
}