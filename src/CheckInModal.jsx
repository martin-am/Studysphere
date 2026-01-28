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

  // Handle check-in button click
  const handleCheckIn = async () => {
    triggerHaptic();
    setCheckInState('checking-in');
    setErrorMessage('');

    try {
      // Call the onCheckIn callback and wait for the result
      const success = await onCheckIn(location.id);

      // If MapPage returned false (because we are checked in elsewhere), close modal
      if (success === false) {
        setCheckInState('idle'); // Stop animation
        onClose(); // Close the modal so we can see the error message on the map
        return;
      }

      // Success! Set checked-in state
      setCheckInState('checked-in');
      setCheckInTime(Date.now());
      setElapsedTime(0);
    } catch (error) {
      // Handle error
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

  return (
    <>
      {/* Backdrop with blur */}
      <div
        className={`checkin-modal-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
      />

      {/* Modal Sheet */}
      <div
        ref={modalRef}
        className={`checkin-modal ${isOpen ? 'open' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Drag Handle */}
        <div className="checkin-modal-handle" />

        {/* Modal Content */}
        <div className="checkin-modal-content">
          {/* Location Header */}
          <div className="checkin-modal-header">
            <h2 className="checkin-modal-title">{location.name}</h2>

            {/* Busyness Indicator */}
            {checkInState !== 'checked-in' && (
              <div className="checkin-busyness-indicator">
                <div
                  className="checkin-busyness-dot"
                  style={{ backgroundColor: getBusynessColor(location.busynessLevel) }}
                />
                <span className="checkin-busyness-label">
                  {getBusynessLabel(location.busynessLevel)} Activity
                </span>
              </div>
            )}
          </div>

          {/* Idle State - Show Check In Button */}
          {checkInState === 'idle' && (
            <button
              className="checkin-button"
              onClick={handleCheckIn}
            >
              Check In
            </button>
          )}

          {/* Checking In State - Show Loading */}
          {checkInState === 'checking-in' && (
            <div className="checkin-loading-container">
              <div className="checkin-spinner" />
              <p className="checkin-loading-text">Checking in...</p>
            </div>
          )}

          {/* Checked In State - Show Success */}
          {checkInState === 'checked-in' && (
            <div className="checkin-success-container">
              {/* Success Checkmark Animation */}
              <div className="checkin-success-icon">
                <svg
                  className="checkin-checkmark"
                  viewBox="0 0 52 52"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle
                    className="checkin-checkmark-circle"
                    cx="26"
                    cy="26"
                    r="25"
                    fill="none"
                  />
                  <path
                    className="checkin-checkmark-check"
                    fill="none"
                    d="M14.1 27.2l7.1 7.2 16.7-16.8"
                  />
                </svg>
              </div>

              {/* Success Message */}
              <p className="checkin-success-message">
                Checked in at {location.name}
              </p>
              <p>(Click/Tap outside to close)</p>

              {/* Timer */}
              <div className="checkin-timer">
                <svg
                  className="checkin-timer-icon"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="checkin-timer-text">
                  {formatElapsedTime(elapsedTime)}
                </span>
              </div>

              {/* Check Out Button */}
              <button
                className="checkin-button checkout-button"
                onClick={handleCheckOut}
              >
                Check Out
              </button>
            </div>
          )}

          {/* Error State - Show Error Message and Retry */}
          {checkInState === 'error' && (
            <div className="checkin-error-container">
              <div className="checkin-error-icon">
                <svg
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <p className="checkin-error-message">{errorMessage}</p>
              <button
                className="checkin-button retry-button"
                onClick={handleRetry}
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default CheckInModal;
