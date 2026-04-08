import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpotBrowser } from '../../../features/spots/context/SpotBrowserContext';
import { useSpots } from '../../../features/spots/context/SpotsContext';
import { useFavorites } from '../../../features/spots/hooks/useFavorites';
import AuthRequiredModal from '../../../components/AuthRequiredModal';
import AmenityIcon from '../../../features/spots/components/AmenityIcon';

// --- GEOLOCATION HELPERS ---
const getUserLocation = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by your browser."));
    } else {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          reject(error);
        }
      );
    }
  });
};

const getDistanceFromLatLonInM = (lat1, lon1, lat2, lon2) => {
  var R = 6371; // Radius of the earth in km
  var dLat = deg2rad(lat2 - lat1);  // deg2rad below
  var dLon = deg2rad(lon2 - lon1);
  var a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
    ;
  var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  var d = R * c; // Distance in km
  return d * 1000; // Distance in meters
};

const deg2rad = (deg) => {
  return deg * (Math.PI / 180);
};

const isWithinRange = (userCoords, spotCoords, rangeMeters) => {
  if (!userCoords || !spotCoords) return false;
  const distance = getDistanceFromLatLonInM(userCoords.lat, userCoords.lng, spotCoords.lat, spotCoords.lng);
  return distance <= rangeMeters;
};

const SpotActionModal = ({ isOpen, location, currentCheckIn, onCheckIn, onCheckOut, onClose, userLocation, initialMode = 'check-in', themeContext = 'map' }) => {
  // viewState: 'menu' | 'check-in' | 'checking-in' | 'checked-in' | 'error' | 'idle'
  const [viewState, setViewState] = useState(initialMode);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const navigate = useNavigate();
  const { setLastClickedId } = useSpotBrowser();
  const { spots: studySpots } = useSpots(); // Use context data
  const { favorites, toggleFavorite, isAuthed } = useFavorites(); // Added hook call
  const [checkInTime, setCheckInTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  // ... (rest of state)
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [seconds, setSeconds] = useState('');

  const [touchStart, setTouchStart] = useState(null);
  const [touchOffset, setTouchOffset] = useState(0);
  const modalRef = useRef(null);
  const timerRef = useRef(null);
  const autoCloseRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const [lastCheckInDuration, setLastCheckInDuration] = useState(null);

  // Update onCloseRef whenever the prop changes
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // --- HANDLERS ---
  const handleMapClick = () => {
    if (!location || !location.coords) return;
    onClose();
    // Navigate to MapPage with state to trigger routing
    navigate('/', {
      state: {
        spotToFind: { name: location.name, coords: location.coords },
        id: Date.now()
      }
    });
  };

  const handleCreatePostClick = () => {
    if (!location || !location.id) return;
    onClose();
    navigate('/create', {
      state: {
        buildingId: location.id
      }
    });
  };

  const handleFavoriteClick = (e) => {
    e.stopPropagation();
    if (!isAuthed) {
      setShowAuthModal(true);
      return;
    }
    toggleFavorite(location.id);
  };

  // ... (handleMoreInfoClick, handleStartCheckInClick, etc. - keep existing)

  const handleMoreInfoClick = () => {
    navigate(`/spots/${location.id}`);
  };

  const handleStartCheckInClick = () => {
    setViewState('check-in'); // Switch to the timer form
  };

  // ... (getBusynessColor, getBusynessLabel, triggerHaptic, formatElapsedTime - keep existing)

  const getBusynessColor = (level) => {
    if (!level && level !== 0) return 'gray';
    const pct = typeof level === 'number' ? level : 0;
    if (pct >= 80) return '#ef4444'; // Red for very busy
    if (pct >= 60) return '#f59e0b'; // Orange for moderately busy
    if (pct >= 30) return '#eab308'; // Yellow for somewhat busy
    return '#22c55e'; // Green for not busy
  };

  const getBusynessLabel = (level) => {
    if (!level && level !== 0) return 'Unknown';
    const pct = typeof level === 'number' ? level : 0;
    if (pct >= 80) return 'Very Busy';
    if (pct >= 60) return 'Moderately Busy';
    if (pct >= 30) return 'Somewhat Busy';
    return 'Not Busy';
  };

  const triggerHaptic = () => {
    if ('vibrate' in navigator) navigator.vibrate(50);
  };

  const formatElapsedTime = (secondsElapsed) => {
    const expectedEndStr = localStorage.getItem('studySphere_expected_end_time');
    let remainingSeconds = 0;
    
    if (expectedEndStr) {
      const expectedEnd = parseInt(expectedEndStr, 10);
      remainingSeconds = Math.max(0, Math.floor((expectedEnd - Date.now()) / 1000));
    } else if (lastCheckInDuration !== null) {
      remainingSeconds = Math.max(0, Math.floor(lastCheckInDuration / 1000) - secondsElapsed);
    } else {
      // Fallback
      const mins = Math.floor(secondsElapsed / 60);
      const secs = secondsElapsed % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    const hrs = Math.floor(remainingSeconds / 3600);
    const mins = Math.floor((remainingSeconds % 3600) / 60);
    const secs = remainingSeconds % 60;
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // --- CHECK-IN LOGIC ---
  const handleCheckIn = async () => {
    triggerHaptic();
    setErrorMessage('');

    const h = parseInt(hours || '0', 10);
    const m = parseInt(minutes || '0', 10);
    const s = parseInt(seconds || '0', 10);
    const totalMs = (h * 3600000) + (m * 60000) + (s * 1000);

    if (totalMs <= 0) {
      setErrorMessage("Please enter a valid time duration.");
      return;
    }

    setViewState('checking-in');

    try {
      // 1. Get User Location (Use prop if available, else fetch)
      let userCoords = userLocation;
      if (!userCoords) {
        try {
          userCoords = await getUserLocation();
        } catch (e) {
          console.warn("Location fetch failed:", e);
          // Proceeding without userCoords will fail the range check below
          // unless we decide to skip it. For now, we enforce it.
        }
      }

      // 2. Determine Target Coordinates
      // Priority: location.coords prop > studySpots lookup
      let targetCoords = location.coords;
      let targetName = location.name;

      if (!targetCoords) {
        // Fallback to finding it in the context data
        const targetSpot = studySpots.find(s => s.id === parseInt(location.id));
        if (targetSpot) {
          targetCoords = targetSpot.coords;
          targetName = targetSpot.name;
        }
      }

      if (!targetCoords) {
        throw new Error("Could not determine spot location coordinates.");
      }

      // 3. Verify Range
      // Relaxed range to 150m as requested (Strict Geofence)
      const MAX_RANGE_METERS = 150; // 800m range
      if (userCoords) {
        const isCloseEnough = isWithinRange(userCoords, { lat: targetCoords[1], lng: targetCoords[0] }, MAX_RANGE_METERS);
        // data usually [lng, lat] for MapLibre/GeoJSON, verify!
        // studySpotsData.js says: coords: [-72.25..., 41.80...] (lng, lat)
        // isWithinRange expects { lat, lng } objects usually?
        // Let's check getDistanceFromLatLonInM: lat1, lon1...
        // isWithinRange implementation:
        // const distance = getDistanceFromLatLonInM(userCoords.lat, userCoords.lng, spotCoords.lat, spotCoords.lng);
        // So spotCoords must be { lat, lng }.

        // If targetCoords is array [lng, lat]:
        const spotCoordsObj = Array.isArray(targetCoords)
          ? { lng: targetCoords[0], lat: targetCoords[1] }
          : targetCoords;

        const dist = getDistanceFromLatLonInM(userCoords.lat, userCoords.lng, spotCoordsObj.lat, spotCoordsObj.lng);

        if (dist > MAX_RANGE_METERS) {
          throw new Error(`You are too far from ${targetName}. (${Math.round(dist)}m away, max ${MAX_RANGE_METERS}m)`);
        }
      } else {
        // Optionally allow check-in if GPS fails? User req implies "even if I am near".
        // If we don't have userCoords, we can't verify.
        throw new Error("Could not determine your location. Please ensure GPS is enabled.");
      }

      // 4. Submit
      const success = await onCheckIn(location.id, totalMs);

      if (success === false) {
        setViewState('check-in'); // Go back
      } else {
        localStorage.setItem('studySphere_expected_end_time', (Date.now() + totalMs).toString());
        setViewState('checked-in');
        setCheckInTime(Date.now());
        setElapsedTime(0);
        setLastCheckInDuration(totalMs);
        setHours(''); setMinutes(''); setSeconds('');

        // Non-blocking notification request AFTER success
        if ("Notification" in window && Notification.permission === "default") {
          Notification.requestPermission().catch(() => { });
        }
      }
    } catch (error) {
      console.error("Check-in failed:", error);
      setViewState('error');
      setErrorMessage(error.message);
    }
  };

  const handleCheckOut = async () => {
    triggerHaptic();
    setViewState('checking-in');
    try {
      await onCheckOut(location.id);
      localStorage.removeItem('studySphere_expected_end_time');
      setViewState('idle'); // or 'menu' depending on preference, but 'idle' effectively resets next open
      setCheckInTime(null);
      setElapsedTime(0);
      setTimeout(() => { onClose(); }, 300);
    } catch (error) {
      setViewState('error');
      setErrorMessage("Failed to check out. Please try again.");
    }
  };

  const handleRetry = () => {
    triggerHaptic();
    // If we failed during check-in, go back to check-in form
    setViewState(initialMode === 'menu' ? 'menu' : 'check-in');
    setErrorMessage('');
  };

  // --- EFFECTS ---
  useEffect(() => {
    if (checkInState === 'checked-in' && checkInTime) {
      timerRef.current = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - checkInTime) / 1000));
      }, 1000);

      // Auto-close logic: Close after 5 seconds OR when the timer finishes (if short)
      // If we don't have lastCheckInDuration (e.g. reopened modal), default to 5s
      const durationMs = lastCheckInDuration || 5000;
      const autoCloseTime = Math.min(5000, durationMs);
      
      autoCloseRef.current = setTimeout(() => {
        onCloseRef.current();
      }, autoCloseTime);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      if (autoCloseRef.current) clearTimeout(autoCloseRef.current);
    }
    return () => { 
      if (timerRef.current) clearInterval(timerRef.current);
      if (autoCloseRef.current) clearTimeout(autoCloseRef.current);
    };
  }, [viewState, checkInTime, lastCheckInDuration]);

  // Sync state with props
  useEffect(() => {
    if (isOpen) {
      if (currentCheckIn) {
        setViewState('checked-in');
        const newTime = new Date(currentCheckIn.created_at).getTime();
        // Only update if the timestamp is different or not set
        if (checkInTime !== newTime) {
          setCheckInTime(newTime);
          setElapsedTime(Math.floor((Date.now() - newTime) / 1000));
        }
      } else {
        // Reset to initial mode (Menu or Check-In Form)
        setViewState(initialMode);
        setCheckInTime(null);
        setErrorMessage('');
      }
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      // Reset after animation
      setTimeout(() => {
        setViewState('idle');
        setCheckInTime(null);
        setHours(''); setMinutes(''); setSeconds('');
        setErrorMessage('');
        setShowAuthModal(false);
      }, 300);
    }
  }, [isOpen, currentCheckIn, initialMode]);

  // Compatibility mapping for existing code using 'checkInState' variable name
  // I used 'viewState' above to be clearer, but let's alias it if needed or just use viewState.
  const checkInState = viewState;
  const setCheckInState = setViewState;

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
      if (modalRef.current) modalRef.current.style.transform = `translate(-50%, calc(-50% + ${Math.min(offset, 200)}px))`;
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
        className={`checkin-modal theme-${themeContext} ${isOpen ? 'open' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="checkin-modal-handle" />
        <div className="checkin-modal-content">
          <div className="checkin-modal-header">
            <div style={{ position: 'relative', width: '100%', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                {/* Favorite Button (Top Left) */}
                <button
                  onClick={handleFavoriteClick}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0',
                    display: 'flex',
                    alignItems: 'center',
                    marginBottom: '2px' // Adjusted to visually center with text
                  }}
                >
                  <AmenityIcon
                    type="heart"
                    size={24}
                    style={{
                      fill: favorites.includes(location.id) ? '#ff4081' : 'none',
                      stroke: favorites.includes(location.id) ? '#ff4081' : 'var(--text-primary)',
                      strokeWidth: 2
                    }}
                  />
                </button>
                <h2 className="checkin-modal-title" style={{ margin: 0, display: 'flex', alignItems: 'center' }}>{location.name}</h2>
              </div>
              {/* Close button if needed, but handle is usually enough */}
            </div>
            {/* Show busyness */}
            {viewState !== 'checked-in' && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="checkin-busyness-indicator">
                  <div className="checkin-busyness-dot" style={{ backgroundColor: getBusynessColor(location.busynessLevel) }} />
                  <span className="checkin-busyness-label">{getBusynessLabel(location.busynessLevel)}</span>
                </div>
              </div>
            )}
          </div>

          {/* ... (Menu and Form Content check-in-menu-container etc - keep existing) */}
          {/* --- MENU STATE --- */}
          {viewState === 'menu' && (
            <div className="checkin-menu-container" style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
              
              <button 
                onClick={handleCreatePostClick} 
                className="cm-menu-btn post-btn"
                style={{ flexDirection: 'row', padding: '12px', width: '100%' }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="cm-icon" style={{ width: '24px', height: '24px' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                </svg>
                <span style={{ fontSize: '1rem' }}>Create Post</span>
              </button>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <button onClick={handleStartCheckInClick} className="cm-menu-btn checkin-btn">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="cm-icon">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                  <span style={{ fontSize: '0.8rem', textAlign: 'center' }}>Check In</span>
                </button>

                <button onClick={handleMoreInfoClick} className="cm-menu-btn info-btn">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="cm-icon">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                  <span style={{ fontSize: '0.8rem', textAlign: 'center' }}>More Info</span>
                </button>

                <button onClick={handleMapClick} className="cm-menu-btn map-btn">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="cm-icon">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
                  </svg>
                  <span style={{ fontSize: '0.8rem', textAlign: 'center' }}>Directions</span>
                </button>
              </div>
            </div>
          )}

          {/* --- CHECK-IN FORM STATE --- */}
          {viewState === 'check-in' && (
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

              <div style={{ display: 'flex', gap: '10px' }}>
                {initialMode === 'menu' && (
                  <button className="checkin-button secondary" onClick={() => setViewState('menu')}>Back</button>
                )}
                <button className="checkin-button" onClick={handleCheckIn}>
                  Start Check-In
                </button>
              </div>
            </div>
          )}

          {/* --- LOADING STATE --- */}
          {viewState === 'checking-in' && (
            <div className="checkin-loading-container">
              <div className="checkin-spinner" />
              <p className="checkin-loading-text">Requesting...</p>
            </div>
          )}

          {/* --- SUCCESS STATE --- */}
          {viewState === 'checked-in' && (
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

          {/* --- ERROR STATE --- */}
          {viewState === 'error' && (
            <div className="checkin-error-container">
              <div className="checkin-error-icon">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: '48px', height: '48px' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
                </svg>
              </div>
              <p className="checkin-error-message">{errorMessage}</p>
              <button className="checkin-button retry-button" onClick={handleRetry}>Try Again</button>
            </div>
          )}

          <AuthRequiredModal
            isOpen={showAuthModal}
            onClose={() => setShowAuthModal(false)}
            message="Sign in to favorite spots and check in."
          />

          {/* Inline Styles for new Menu Buttons */}
          <style>{`
             .cm-menu-btn {
                 flex: 1;
                 display: flex;
                 flex-direction: column;
                 align-items: center;
                 justify-content: center;
                 gap: 8px;
                 padding: 16px 8px;
                 border-radius: 12px;
                 border: none;
                 cursor: pointer;
                 transition: transform 0.1s;
                 font-weight: 600;
                 font-size: 0.9rem;
                 color: var(--text-primary);
                 background: var(--bg-secondary);
             }
             .cm-menu-btn:active { transform: scale(0.96); }
             .cm-icon { 
               width: 32px; 
               height: 32px; 
             }
             
             /* Light Mode Defaults */
             .map-btn { background: #e0f2fe; color: #0284c7; }
             .info-btn { background: #f3f4f6; color: #4b5563; }
             .checkin-btn { background: #dcfce7; color: #16a34a; }
             .post-btn { background: #f3e8ff; color: #9333ea; }

             /* Dark Mode Overrides */
             html.dark-mode .map-btn { background: #0c4a6e; color: #7dd3fc; }
             html.dark-mode .info-btn { background: #374151; color: #d1d5db; }
             html.dark-mode .checkin-btn { background: #14532d; color: #86efac; }
             html.dark-mode .post-btn { background: #4c1d95; color: #c084fc; }

             .checkin-button.secondary {
                 background: transparent;
                 border: 1px solid var(--border-color);
                 color: var(--text-primary);
                 flex: 1;
             }
          `}</style>
        </div>
      </div>
    </>
  );
};

export default SpotActionModal;