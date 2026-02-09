import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
// 1. IMPORT GEOFENCING UTILS & DATA
import { getUserLocation, isWithinRange } from './utils/geofencing';
import { studySpots } from './studySpotsData';

const CheckInModal = ({ isOpen, location, currentCheckIn, onCheckIn, onCheckOut, onClose, userLocation }) => {  const [checkInState, setCheckInState] = useState('idle'); 
  const navigate = useNavigate();
  const [checkInTime, setCheckInTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Time Inputs (Your Feature)
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [seconds, setSeconds] = useState('');

  const [touchStart, setTouchStart] = useState(null);
  const [touchOffset, setTouchOffset] = useState(0);
  const modalRef = useRef(null);
  const timerRef = useRef(null);

  // --- NEW: Handle Map Button Click ---
  const handleMapClick = () => {
    if (!location || !location.coords) {
        console.error("No coordinates available for this location");
        return;
    }

    // 1. Close the modal so the user can see the map
    onClose();

    // 2. Navigate to MapPage (current page) with state to trigger routing
    // This re-triggers the "Effect to HANDLE SPOT NAVIGATION" in MapPage.jsx
    navigate('/', {
      state: {
        spotToFind: {
          name: location.name,
          coords: location.coords 
        },
        id: Date.now() // Unique ID to force the effect to run
      }
    });
  };

  // --- HELPER FUNCTIONS ---
  const getBusynessColor = (level) => {
    if (!level) return 'gray';
    const normalizedLevel = level.toLowerCase();
    if (normalizedLevel === 'low' || normalizedLevel === 'green') return '#10b981';
    if (normalizedLevel === 'medium' || normalizedLevel === 'yellow') return '#f59e0b';
    if (normalizedLevel === 'high' || normalizedLevel === 'red') return '#ef4444';
    return '#6b7280';
  };

  const getBusynessLabel = (level) => {
    if (!level) return 'Unknown';
    const normalizedLevel = level.toLowerCase();
    if (normalizedLevel === 'low' || normalizedLevel === 'green') return 'Low';
    if (normalizedLevel === 'medium' || normalizedLevel === 'yellow') return 'Medium';
    if (normalizedLevel === 'high' || normalizedLevel === 'red') return 'High';
    return level;
  };

  const triggerHaptic = () => {
    if ('vibrate' in navigator) navigator.vibrate(50);
  };

  const formatElapsedTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // --- COMBINED CHECK-IN HANDLER (FIXED) ---
  const handleCheckIn = async () => {
    triggerHaptic();
    setErrorMessage('');

    // 1. Validate Time Inputs (YOUR LOGIC)
    const h = parseInt(hours || '0', 10);
    const m = parseInt(minutes || '0', 10);
    const s = parseInt(seconds || '0', 10);
    const totalMs = (h * 3600000) + (m * 60000) + (s * 1000);

    if (totalMs <= 0) {
        setErrorMessage("Please enter a valid time duration.");
        return;
    }

    // 2. Request Notification Permission (YOUR LOGIC)
    if ("Notification" in window) {
      if (Notification.permission === "default") {
        await Notification.requestPermission();
      }
    }

    setCheckInState('checking-in'); // Show spinner

    try {
      // --- 3. FAST GEOFENCING CHECK ---
      console.log("📍 Verifying location...");
      
      // A. Smart Location Retrieval
      // Check if we have a cached location from the map (INSTANT)
      // If not, fall back to querying the GPS hardware (SLOW)
      let userCoords = userLocation;
      
      if (!userCoords) {
        console.log("⚠️ No cached location, querying GPS...");
        userCoords = await getUserLocation();
      } else {
        console.log("⚡ Using cached location!");
      }

      // B. Find Target Spot Data
      const targetSpot = studySpots.find(s => s.id === parseInt(location.id));

      if (!targetSpot) {
        throw new Error("Could not find location data for this spot.");
      }

      // C. Verify Distance (Strict 150m check)
      const isCloseEnough = isWithinRange(userCoords, targetSpot.coords, 150);

      if (!isCloseEnough) {
        throw new Error(`You are too far from ${targetSpot.name}. You must be within 150m.`);
      }
      
      // 4. Proceed to Check In (YOUR LOGIC)
      // We pass totalMs so MapPage knows when to auto-checkout
      const success = await onCheckIn(location.id, totalMs);

      if (success === false) {
        // If the database update failed for some reason
        setCheckInState('idle');
      } else {
        // Success!
        setCheckInState('checked-in');
        setCheckInTime(Date.now());
        setElapsedTime(0);
        setHours(''); setMinutes(''); setSeconds('');
      }

    } catch (error) {
      console.error("Check-in failed:", error);
      setCheckInState('error');
      // Show specific error (e.g. "You are too far") or generic fallback
      setErrorMessage(error.message || 'Failed to check in.');
    }
  };

  // --- CHECK OUT HANDLER ---
  const handleCheckOut = async () => {
    triggerHaptic();
    setCheckInState('checking-in');
    try {
      await onCheckOut(location.id);
      setCheckInState('idle');
      setCheckInTime(null);
      setElapsedTime(0);
      setTimeout(() => { onClose(); }, 300);
    } catch (error) {
      setCheckInState('error');
      setErrorMessage(error.message || 'Failed to check out.');
    }
  };

  const handleRetry = () => {
    triggerHaptic();
    setCheckInState('idle');
    setErrorMessage('');
  };

  // --- EFFECTS & TIMERS ---
  
  // Timer for elapsed time
  useEffect(() => {
    if (checkInState === 'checked-in' && checkInTime) {
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - checkInTime) / 1000);
        setElapsedTime(elapsed);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [checkInState, checkInTime]);

  // Sync state with props (FIXED TO PREVENT LOOPS)
  useEffect(() => {
    if (isOpen) {
      if (currentCheckIn) {
        setCheckInState('checked-in');
        setCheckInTime(new Date(currentCheckIn.created_at).getTime());
        setErrorMessage('');
      } else {
        // Only reset to idle if we aren't currently busy (to prevent overwriting loading state)
        setCheckInState((prev) => {
            if (prev === 'checking-in' || prev === 'error') return prev;
            return 'idle';
        });
        setCheckInTime(null);
        setElapsedTime(0);
      }
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setTimeout(() => {
         setCheckInState('idle');
         setCheckInTime(null);
         setHours(''); setMinutes(''); setSeconds('');
         setErrorMessage('');
      }, 300);
    }
  }, [isOpen, currentCheckIn]);

  // --- TOUCH HANDLERS ---
  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    setTouchStart(touch.clientY);
    setTouchOffset(0);
  };
  const handleTouchMove = (e) => {
    if (touchStart === null) return;
    const touch = e.touches[0];
    const offset = touch.clientY - touchStart;
    if (offset > 0) {
      setTouchOffset(offset);
      if (modalRef.current) modalRef.current.style.transform = `translateY(${Math.min(offset, 200)}px)`;
    }
  };
  const handleTouchEnd = () => {
    if (touchOffset > 100) onClose();
    if (modalRef.current) modalRef.current.style.transform = '';
    setTouchStart(null);
    setTouchOffset(0);
  };

  if (!isOpen || !location) return null;

  return (
    <>
      <div className={`checkin-modal-backdrop ${isOpen ? 'open' : ''}`} onClick={onClose} />
      <div
        ref={modalRef}
        className={`checkin-modal ${isOpen ? 'open' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="checkin-modal-handle" />
        <div className="checkin-modal-content">
          <div className="checkin-modal-header">
            {/* 3. Updated Header Layout */}
            <div style={{ position: 'relative', width: '100%', marginBottom: '12px' }}>
                <h2 className="checkin-modal-title" style={{ paddingRight: '60px' }}>{location.name}</h2>
                
                {/* 4. The New Map Button */}
                <button 
                  onClick={handleMapClick}
                  className="checkin-map-btn"
                >
                  <img 
                    src="https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/location_marker.png" 
                    alt="Map" 
                  />
                  <span>Map</span>
                </button>
            </div>
            {checkInState !== 'checked-in' && (
              <div className="checkin-busyness-indicator">
                <div className="checkin-busyness-dot" style={{ backgroundColor: getBusynessColor(location.busynessLevel) }} />
                <span className="checkin-busyness-label">{getBusynessLabel(location.busynessLevel)} Activity</span>
              </div>
            )}
          </div>

          {/* IDLE STATE: SHOW TIME INPUTS */}
          {checkInState === 'idle' && (
            <div style={{ width: '100%' }}>
              <p style={{ textAlign: 'center', marginBottom: '20px', color: '#6b7280', fontSize: '14px' }}>
                Set your study timer:
              </p>
              
              <div className="time-input-group">
                <div className="time-input-wrapper">
                  <input className="time-input" type="number" min="0" placeholder="00" value={hours} onChange={(e) => setHours(e.target.value)} />
                  <span className="time-label">Hr</span>
                </div>
                <div className="time-input-wrapper">
                  <input className="time-input" type="number" min="0" max="59" placeholder="00" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
                  <span className="time-label">Min</span>
                </div>
                <div className="time-input-wrapper">
                  <input className="time-input" type="number" min="0" max="59" placeholder="00" value={seconds} onChange={(e) => setSeconds(e.target.value)} />
                  <span className="time-label">Sec</span>
                </div>
              </div>

              <button className="checkin-button" onClick={handleCheckIn}>
                Start Check-In
              </button>
            </div>
          )}

          {/* LOADING STATE */}
          {checkInState === 'checking-in' && (
            <div className="checkin-loading-container">
              <div className="checkin-spinner" />
              <p className="checkin-loading-text">Verifying location...</p>
            </div>
          )}

          {/* SUCCESS STATE */}
          {checkInState === 'checked-in' && (
            <div className="checkin-success-container">
              <div className="checkin-success-icon">
                <svg className="checkin-checkmark" viewBox="0 0 52 52">
                  <circle className="checkin-checkmark-circle" cx="26" cy="26" r="25" fill="none" />
                  <path className="checkin-checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
                </svg>
              </div>
              <p className="checkin-success-message">Checked in at {location.name}</p>
              <div className="checkin-timer">
                <span className="checkin-timer-text">{formatElapsedTime(elapsedTime)}</span>
              </div>
              <button className="checkin-button checkout-button" onClick={handleCheckOut}>Check Out</button>
            </div>
          )}

          {/* ERROR STATE */}
          {checkInState === 'error' && (
            <div className="checkin-error-container">
              <div className="checkin-error-icon">
                {/* Show Map Icon if it's a location error, otherwise alert icon */}
                {errorMessage.toLowerCase().includes('too far') ? (
                   <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                   </svg>
                ) : (
                   <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                   </svg>
                )}
              </div>
              <p className="checkin-error-message">{errorMessage}</p>
              <button className="checkin-button retry-button" onClick={handleRetry}>Try Again</button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default CheckInModal;