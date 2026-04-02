import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpotBrowser } from '../../../features/spots/context/SpotBrowserContext';
import { useSpots } from '../../../features/spots/context/SpotsContext';
import { useFavorites } from '../../../features/spots/hooks/useFavorites';
import AuthRequiredModal from '../../../components/AuthRequiredModal';
import AmenityIcon from '../../../features/spots/components/AmenityIcon';
import { MapPin, Info, Clock } from 'lucide-react';
import './SpotActionModal.css';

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

  const formatElapsedTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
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
        setViewState('checked-in');
        setCheckInTime(Date.now());
        setElapsedTime(0);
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
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [viewState, checkInTime]);

  // Sync state with props
  useEffect(() => {
    if (isOpen) {
      if (currentCheckIn) {
        setViewState('checked-in');
        setCheckInTime(new Date(currentCheckIn.created_at).getTime());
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
        className={`checkin-modal theme-${themeContext} ${isOpen ? 'open' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="checkin-modal-handle" />
        <div className="checkin-modal-content">
          <div className="checkin-modal-header spot-action-header">
            <div className="spot-action-header__top">
              <button
                type="button"
                className="spot-action-favorite-btn"
                onClick={handleFavoriteClick}
                aria-label={favorites.includes(location.id) ? 'Remove from favorites' : 'Add to favorites'}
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
              <h2 className="checkin-modal-title spot-action-title">{location.name}</h2>
            </div>
            {viewState !== 'checked-in' && (
              <div className="spot-action-status">
                <div className="checkin-busyness-indicator spot-action-busyness">
                  <div className="checkin-busyness-dot" style={{ backgroundColor: getBusynessColor(location.busynessLevel) }} />
                  <span className="checkin-busyness-label">{getBusynessLabel(location.busynessLevel)}</span>
                </div>
              </div>
            )}
          </div>

          {/* ... (Menu and Form Content check-in-menu-container etc - keep existing) */}
          {/* --- MENU STATE --- */}
          {viewState === 'menu' && (
            <div className="spot-action-menu">
              <button type="button" onClick={handleMapClick} className="spot-action-menu__btn spot-action-menu__btn--directions">
                <MapPin className="spot-action-menu__icon" strokeWidth={2} aria-hidden />
                <span>Directions</span>
              </button>
              <button type="button" onClick={handleMoreInfoClick} className="spot-action-menu__btn spot-action-menu__btn--info">
                <Info className="spot-action-menu__icon" strokeWidth={2} aria-hidden />
                <span>More info</span>
              </button>
              <button type="button" onClick={handleStartCheckInClick} className="spot-action-menu__btn spot-action-menu__btn--checkin">
                <Clock className="spot-action-menu__icon" strokeWidth={2} aria-hidden />
                <span>Check in</span>
              </button>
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
        </div>
      </div>
    </>
  );
};

export default SpotActionModal;