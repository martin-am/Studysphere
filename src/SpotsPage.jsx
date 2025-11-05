// src/SpotsPage.jsx
import { useNavigate } from 'react-router-dom';
import { studySpots } from './studySpotsData';

// // --- Data (same as before) ---
// const studySpots = [
//   {
//     id: 1,
//     name: "Homer Babbidge Library",
//     coords: [-72.2516, 41.8066],
//     imageUrl: "https://lib.uconn.edu/wp-content/uploads/2014/12/hbl.jpg"
//   },
//   {
//     id: 2,
//     name: "Wilbur Cross Building",
//     coords: [-72.25176, 41.80921],
//     imageUrl: "//live.staticflickr.com/1678/26286376731_2b0ce3ff7e_k.jpg"
//   },
//   {
//     id: 3,
//     name: "Henry Ruthven Monteith Building",
//     coords: [-72.24926, 41.80695],
//     imageUrl: "https://today.uconn.edu/wp-content/uploads/2014/03/Monteith100621a097.jpg"
//   },
//   {
//     id: 4,
//     name: "Edward V. Gant Science Complex",
//     coords: [-72.25709, 41.80958],
//     imageUrl: "https://er9bjtyxsrb.exactdn.com/wp-content/uploads/2023/07/UConn-Gant-Science-Complex_Exterior-01-Goody-Clancy.jpg?strip=all&lossy=1&quality=92&ssl=1"
//   },
//   {
//     id: 5,
//     name: "Science 1 Research Center",
//     coords: [-72.25969, 41.80757],
//     imageUrl: "https://cosp-p-001-delivery.sitecorecontenthub.cloud/api/public/content/9ac6483f4ecf4499aa3b9764250dac34?v=48a4bbed&la=en&h=470&w=1024"
//   },
//   {
//     id: 6,
//     name: "Info. Tech. Engineering Building (ITEB)",
//     nameShort: "ITEB",
//     coords: [-72.25288, 41.80653],
//     imageUrl: "https://ogind.com/wp-content/uploads/2015/05/uconn-ite-0.jpg"
//   },
// ];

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