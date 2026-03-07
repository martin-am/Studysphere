// src/DirectionsBar.jsx
import { useRouting } from '../../../RoutingContext';

const styles = {
  bar: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    height: '56px',
    backgroundColor: '#ffffffff', // Black background for directions
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 10px',
    zIndex: 2000,
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
  info: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left',
  },
  eta: {
    fontSize: '1rem',
    fontWeight: 'bold',
  },
  distance: {
    fontSize: '0.9rem',
    color: '#000000ff',
  },
  stopButton: {
    background: '#dc3545', // Red
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 16px',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
  }
};

export default function DirectionsBar() {
  const { eta, distance, stopRouting } = useRouting();

  return (
    <div style={styles.bar}>
      <div style={styles.info}>
        <div style={styles.eta}>{eta}</div>
        <div style={styles.distance}>
          {/* Format distance to 2 decimal places */}
          {distance.toFixed(2)} miles
        </div>
      </div>
      <button style={styles.stopButton} onClick={stopRouting}>
        Stop
      </button>
    </div>
  );
}