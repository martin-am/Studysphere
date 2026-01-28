import { useState, useEffect, useRef } from 'react';

/**
 * CheckInModal - Mobile-first check-in modal for campus study spaces
 * Appears as a bottom sheet overlay when a map marker is tapped
 *
 * @param {Object} props
 * @param {boolean} props.isOpen - Controls modal visibility
 * @param {Object} props.location - Location data { id, name, busynessLevel }
 * @param {Function} props.onCheckIn - Callback when user checks in (receives locationId)
 * @param {Function} props.onCheckOut - Callback when user checks out (receives locationId)
 * @param {Function} props.onClose - Callback to close the modal
 */
const CheckInModal = ({ isOpen, location, currentCheckIn, onCheckIn, onCheckOut, onClose }) => {  const [checkInState, setCheckInState] = useState('idle'); // idle, checking-in, checked-in, error
  const [checkInTime, setCheckInTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [seconds, setSeconds] = useState('');
  const [touchStart, setTouchStart] = useState(null);
  const [touchOffset, setTouchOffset] = useState(0);
  const modalRef = useRef(null);
  const timerRef = useRef(null);

  // Get busyness color based on level
  const getBusynessColor = (level) => {
    if (!level) return 'gray';
    const normalizedLevel = level.toLowerCase();
    if (normalizedLevel === 'low' || normalizedLevel === 'green') return '#10b981'; // green
    if (normalizedLevel === 'medium' || normalizedLevel === 'yellow') return '#f59e0b'; // yellow
    if (normalizedLevel === 'high' || normalizedLevel === 'red') return '#ef4444'; // red
    return '#6b7280'; // gray fallback
  };

  // Get busyness label
  const getBusynessLabel = (level) => {
    if (!level) return 'Unknown';
    const normalizedLevel = level.toLowerCase();
    if (normalizedLevel === 'low' || normalizedLevel === 'green') return 'Low';
    if (normalizedLevel === 'medium' || normalizedLevel === 'yellow') return 'Medium';
    if (normalizedLevel === 'high' || normalizedLevel === 'red') return 'High';
    return level;
  };

  // Haptic feedback helper
  const triggerHaptic = () => {
    if ('vibrate' in navigator) {
      navigator.vibrate(50); // Short haptic pulse
    }
  };

  // --- UPDATED CHECK-IN HANDLER ---
  // --- UPDATED CHECK-IN HANDLER ---
  const handleCheckIn = async () => {
    triggerHaptic();
    setErrorMessage('');

    // 1. Calculate Time
    const h = parseInt(hours || '0', 10);
    const m = parseInt(minutes || '0', 10);
    const s = parseInt(seconds || '0', 10);
    const totalMs = (h * 3600000) + (m * 60000) + (s * 1000);

    if (totalMs <= 0) {
        setErrorMessage("Please enter a valid time duration.");
        return;
    }

    // 2. Request Notification Permission (ENHANCED FIX)
    if ("Notification" in window) {
      if (Notification.permission === "default") {
        // Permission has not been asked yet -> Ask it now.
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          alert("We won't be able to notify you when time is up unless you allow notifications.");
        }
      } else if (Notification.permission === "denied") {
        // Permission was previously denied -> Browser won't ask again -> Tell user manually.
        alert("⚠️ Notifications are blocked in your browser settings!\n\nPlease click the lock icon in your URL bar and 'Allow' notifications to get the timer alert.");
      }
    }

    setCheckInState('checking-in');

    try {
      // 3. Send data to MapPage
      const success = await onCheckIn(location.id, totalMs);

      if (success === false) {
        setCheckInState('idle');
        onClose();
        return;
      }

      setCheckInState('checked-in');
      setCheckInTime(Date.now());
      setElapsedTime(0);
      
      // Clear inputs
      setHours('');
      setMinutes('');
      setSeconds('');

    } catch (error) {
      setCheckInState('error');
      setErrorMessage(error.message || 'Failed to check in. Please try again.');
    }
  };

  // Handle check-out button click
  const handleCheckOut = async () => {
    triggerHaptic();
    setCheckInState('checking-in'); // Show loading state

    try {
      await onCheckOut(location.id);

      // Reset to idle state after successful check-out
      setCheckInState('idle');
      setCheckInTime(null);
      setElapsedTime(0);

      // Close modal after brief delay
      setTimeout(() => {
        onClose();
      // }, 300);
      }, 300);
    } catch (error) {
      setCheckInState('error');
      setErrorMessage(error.message || 'Failed to check out. Please try again.');
    }
  };

  // Handle retry after error
  const handleRetry = () => {
    triggerHaptic();
    setCheckInState('idle');
    setErrorMessage('');
  };

  // Timer for elapsed time when checked in
  useEffect(() => {
    if (checkInState === 'checked-in' && checkInTime) {
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - checkInTime) / 1000);
        setElapsedTime(elapsed);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [checkInState, checkInTime]);

  // Format elapsed time as MM:SS
  const formatElapsedTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Touch handlers for swipe-down gesture
  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    setTouchStart(touch.clientY);
    setTouchOffset(0);
  };

  const handleTouchMove = (e) => {
    if (touchStart === null) return;

    const touch = e.touches[0];
    const offset = touch.clientY - touchStart;

    // Only allow downward swipes
    if (offset > 0) {
      setTouchOffset(offset);

      // Add slight resistance
      if (modalRef.current) {
        modalRef.current.style.transform = `translateY(${Math.min(offset, 200)}px)`;
      }
    }
  };

  const handleTouchEnd = () => {
    if (touchOffset > 100) {
      // Swipe threshold exceeded, close modal
      onClose();
    }

    // Reset
    if (modalRef.current) {
      modalRef.current.style.transform = '';
    }
    setTouchStart(null);
    setTouchOffset(0);
  };

  // // Reset state when modal closes
  // useEffect(() => {
  //   if (!isOpen) {
  //     // Delay reset to allow closing animation
  //     setTimeout(() => {
  //       setCheckInState('idle');
  //       setCheckInTime(null);
  //       setElapsedTime(0);
  //       setErrorMessage('');
  //     }, 300);
  //   }
  // }, [isOpen]);

  // Initialize state based on currentCheckIn prop whenever modal opens
  useEffect(() => {
    if (isOpen) {
      if (currentCheckIn) {
        // If we have an active check-in from Supabase, restore state
        setCheckInState('checked-in');
        setCheckInTime(new Date(currentCheckIn.created_at).getTime());
      } else {
        // Otherwise reset to clean slate
        setCheckInState('idle');
        setCheckInTime(null);
        setElapsedTime(0);
      }
      setErrorMessage('');
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      // Delay reset slightly for animation
      setTimeout(() => {
         setCheckInState('idle');
         setCheckInTime(null);
         setHours('');
         setMinutes('');
         setSeconds('');
      }, 300);
    }
  }, [isOpen, currentCheckIn]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen || !location) return null;

  const inputStyle = {
    fontSize: '16px'
  };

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
            <h2 className="checkin-modal-title">{location.name}</h2>
            {checkInState !== 'checked-in' && (
              <div className="checkin-busyness-indicator">
                {/* ... (busyness dot logic remains same) ... */}
                <div className="checkin-busyness-dot" style={{ backgroundColor: getBusynessColor(location.busynessLevel) }} />
                <span className="checkin-busyness-label">{getBusynessLabel(location.busynessLevel)} Activity</span>
              </div>
            )}
          </div>

          {/* --- UPDATED IDLE STATE WITH NEW CSS --- */}
          {checkInState === 'idle' && (
            <div style={{ width: '100%' }}>
              <p style={{ textAlign: 'center', marginBottom: '20px', color: '#6b7280', fontSize: '14px' }}>
                Set your study timer:
              </p>
              
              <div className="time-input-group">
                <div className="time-input-wrapper">
                  <input
                    className="time-input"
                    type="number" min="0" placeholder="00"
                    value={hours} onChange={(e) => setHours(e.target.value)}
                  />
                  <span className="time-label">Hr</span>
                </div>
                <div className="time-input-wrapper">
                  <input
                    className="time-input"
                    type="number" min="0" max="59" placeholder="00"
                    value={minutes} onChange={(e) => setMinutes(e.target.value)}
                  />
                  <span className="time-label">Min</span>
                </div>
                <div className="time-input-wrapper">
                  <input
                    className="time-input"
                    type="number" min="0" max="59" placeholder="00"
                    value={seconds} onChange={(e) => setSeconds(e.target.value)}
                  />
                  <span className="time-label">Sec</span>
                </div>
              </div>

              <button className="checkin-button" onClick={handleCheckIn}>
                Start Check-In
              </button>
            </div>
          )}
          {/* --------------------------------------- */}

          {checkInState === 'checking-in' && (
             <div className="checkin-loading-container">
               <div className="checkin-spinner" />
               <p className="checkin-loading-text">Checking in...</p>
             </div>
          )}

          {checkInState === 'checked-in' && (
            <div className="checkin-success-container">
              {/* ... (success svg remains same) ... */}
               <div className="checkin-success-icon">
                 <svg className="checkin-checkmark" viewBox="0 0 52 52">
                    <circle className="checkin-checkmark-circle" cx="26" cy="26" r="25" fill="none" />
                    <path className="checkin-checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
                 </svg>
               </div>
              <p className="checkin-success-message">Checked in at {location.name}</p>
              <div className="checkin-timer">
                {/* ... (timer svg remains same) ... */}
                 <span className="checkin-timer-text">{formatElapsedTime(elapsedTime)}</span>
              </div>
              <p className="checkin-success-message">(Tap outside to proceed)</p>
              <button className="checkin-button checkout-button" onClick={handleCheckOut}>Check Out</button>
            </div>
          )}

          {checkInState === 'error' && (
            // ... (error state remains same) ...
             <div className="checkin-error-container">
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