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
 * @param {Object} props.user - Current authenticated user (optional)
 */
const CheckInModal = ({ isOpen, location, currentCheckIn, onCheckIn, onCheckOut, onClose, user }) => {
  const [checkInState, setCheckInState] = useState('idle'); // idle, checking-in, checked-in, error
  const [checkInTime, setCheckInTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [touchStart, setTouchStart] = useState(null);
  const [touchOffset, setTouchOffset] = useState(0);
  const [selectedDuration, setSelectedDuration] = useState(null); // Minutes
  const [customHours, setCustomHours] = useState(''); // String input for hours
  const [customMinutes, setCustomMinutes] = useState(''); // String input for minutes
  const [durationTimerId, setDurationTimerId] = useState(null); // setTimeout ID
  const [notificationShown, setNotificationShown] = useState(false); // Prevent duplicates
  const [email, setEmail] = useState(''); // Email for review link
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
      // Request notification permission if duration was selected
      if (selectedDuration) {
        await requestNotificationPermission();
      }

      // Call the onCheckIn callback with location ID, optional duration, and email
      const success = await onCheckIn(location.id, selectedDuration, email);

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
      setNotificationShown(false);

      // Set up timer for duration expiration
      if (selectedDuration) {
        setupDurationTimer(selectedDuration);
      }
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

    // Clear duration timer
    if (durationTimerId) {
      clearTimeout(durationTimerId);
      setDurationTimerId(null);
    }

    try {
      await onCheckOut(location.id);

      // Reset all state after successful check-out
      setCheckInState('idle');
      setCheckInTime(null);
      setElapsedTime(0);
      setSelectedDuration(null);
      setCustomHours('');
      setCustomMinutes('');
      setNotificationShown(false);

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

  // Handle preset duration selection
  const handleDurationSelect = (minutes) => {
    triggerHaptic();
    setSelectedDuration(minutes);
    setCustomHours('');
    setCustomMinutes('');
  };

  // Handle custom hours input
  const handleCustomHoursChange = (e) => {
    const value = e.target.value;
    setCustomHours(value);
    calculateCustomDuration(value, customMinutes);
  };

  // Handle custom minutes input
  const handleCustomMinutesChange = (e) => {
    const value = e.target.value;
    setCustomMinutes(value);
    calculateCustomDuration(customHours, value);
  };

  // Calculate total duration in minutes from hours and minutes
  const calculateCustomDuration = (hours, minutes) => {
    const h = hours && !isNaN(hours) ? parseInt(hours) : 0;
    const m = minutes && !isNaN(minutes) ? parseInt(minutes) : 0;
    const totalMinutes = h * 60 + m;

    if (totalMinutes > 0) {
      setSelectedDuration(totalMinutes);
    } else {
      setSelectedDuration(null);
    }
  };

  // Request notification permission
  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch (error) {
        console.warn('Notification permission failed:', error);
      }
    }
  };

  // Set up timer for duration expiration
  const setupDurationTimer = (durationMinutes) => {
    if (durationTimerId) clearTimeout(durationTimerId);

    const timerId = setTimeout(() => {
      showDurationNotification(durationMinutes);
    }, durationMinutes * 60 * 1000);

    setDurationTimerId(timerId);
  };

  // Show notification when duration expires
  const showDurationNotification = (durationMinutes) => {
    if (notificationShown) return;
    setNotificationShown(true);
    triggerHaptic();

    // Browser notification
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Study Session Complete! 📚', {
        body: `Your ${durationMinutes} minute study session at ${location.name} has ended.`,
        icon: '/favicon.ico',
        tag: 'study-duration',
      });
    }

    // In-app alert (fallback)
    const alertEl = document.createElement('div');
    alertEl.className = 'checkin-duration-alert';
    alertEl.innerHTML = `
      <div class="checkin-duration-alert-content">
        <span class="checkin-duration-alert-icon">⏰</span>
        <span class="checkin-duration-alert-text">
          Your ${durationMinutes} min study session is complete!
        </span>
      </div>
    `;

    const modalContent = document.querySelector('.checkin-modal-content');
    if (modalContent) {
      modalContent.insertBefore(alertEl, modalContent.firstChild);
      setTimeout(() => alertEl.remove(), 5000);
    }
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
      if (durationTimerId) {
        clearTimeout(durationTimerId);
      }
    };
  }, [checkInState, checkInTime, durationTimerId]);

  // Format elapsed time as MM:SS
  const formatElapsedTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Format remaining time (or overtime if negative)
  const formatRemainingTime = (durationMinutes, elapsedSeconds) => {
    const durationSeconds = durationMinutes * 60;
    const remainingSeconds = durationSeconds - elapsedSeconds;

    if (remainingSeconds > 0) {
      const mins = Math.floor(remainingSeconds / 60);
      const secs = remainingSeconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    } else {
      const overtimeSeconds = Math.abs(remainingSeconds);
      const mins = Math.floor(overtimeSeconds / 60);
      const secs = overtimeSeconds % 60;
      return `-${mins}:${secs.toString().padStart(2, '0')}`;
    }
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

        // Restore duration timer if it exists and hasn't expired yet
        if (currentCheckIn.duration_minutes && currentCheckIn.expected_checkout_time) {
          const expectedTime = new Date(currentCheckIn.expected_checkout_time).getTime();
          const remainingMs = expectedTime - Date.now();

          if (remainingMs > 0) {
            // Timer still active - restore it
            const remainingMinutes = Math.ceil(remainingMs / (60 * 1000));
            setSelectedDuration(currentCheckIn.duration_minutes);
            setupDurationTimer(remainingMinutes);
          } else {
            // Timer expired while page was closed - show notification now
            setSelectedDuration(currentCheckIn.duration_minutes);
            setNotificationShown(false);
            showDurationNotification(currentCheckIn.duration_minutes);
          }
        }
      } else {
        // Otherwise reset to clean slate
        setCheckInState('idle');
        setCheckInTime(null);
        setElapsedTime(0);
        setSelectedDuration(null);
        setCustomHours('');
        setCustomMinutes('');
      }
      setErrorMessage('');
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      // Delay reset slightly for animation
      setTimeout(() => {
        setCheckInState('idle');
        setCheckInTime(null);
        if (durationTimerId) {
          clearTimeout(durationTimerId);
          setDurationTimerId(null);
        }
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

          {/* Idle State - Show Duration Selector & Check In Button */}
          {checkInState === 'idle' && (
            <>
              <div className="checkin-duration-section">
                <div className="checkin-duration-header">
                  <span className="checkin-duration-title">Study Duration</span>
                  <span className="checkin-duration-subtitle">(Optional)</span>
                </div>

                <div className="checkin-duration-presets">
                  <button
                    className={`checkin-duration-preset ${selectedDuration === 30 ? 'active' : ''}`}
                    onClick={() => handleDurationSelect(30)}
                    type="button"
                  >
                    30 min
                  </button>
                  <button
                    className={`checkin-duration-preset ${selectedDuration === 60 ? 'active' : ''}`}
                    onClick={() => handleDurationSelect(60)}
                    type="button"
                  >
                    1 hour
                  </button>
                </div>

                <div className="checkin-duration-custom">
                  <label htmlFor="custom-hours">Custom:</label>
                  <input
                    id="custom-hours"
                    type="number"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    min="0"
                    max="12"
                    placeholder="Hours"
                    value={customHours}
                    onChange={handleCustomHoursChange}
                    className="checkin-duration-input"
                  />
                  <span className="checkin-duration-unit">hr</span>
                  <input
                    id="custom-minutes"
                    type="number"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    min="0"
                    max="59"
                    placeholder="Mins"
                    value={customMinutes}
                    onChange={handleCustomMinutesChange}
                    className="checkin-duration-input"
                  />
                  <span className="checkin-duration-unit">min</span>
                </div>

                {selectedDuration && (
                  <button
                    className="checkin-duration-clear"
                    onClick={() => {
                      setSelectedDuration(null);
                      setCustomHours('');
                      setCustomMinutes('');
                    }}
                    aria-label="Clear duration"
                    type="button"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Email Input for Reviews (Only if not logged in) */}
              {!user && (
                <div style={{ marginBottom: '20px' }}>
                  <label
                    htmlFor="review-email"
                    style={{
                      display: 'block',
                      fontSize: '14px',
                      fontWeight: '600',
                      marginBottom: '8px',
                      color: 'var(--text-primary)'
                    }}
                  >
                    Email for Receipt & Review (Optional)
                  </label>
                  <input
                    id="review-email"
                    type="email"
                    placeholder="student@uconn.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-primary)',
                      color: 'var(--text-primary)',
                      fontSize: '16px'
                    }}
                  />
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    We'll email you a link to leave a review when you check out.
                  </p>
                </div>
              )}


              <button
                className="checkin-button"
                onClick={handleCheckIn}
              >
                Check In
              </button>
            </>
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
                <div className="checkin-timer-content">
                  <span className="checkin-timer-text">
                    {selectedDuration
                      ? formatRemainingTime(selectedDuration, elapsedTime)
                      : formatElapsedTime(elapsedTime)}
                  </span>
                  {selectedDuration && (
                    <span className="checkin-timer-label">
                      {(selectedDuration * 60 - elapsedTime) >= 0 ? 'remaining' : 'overtime'}
                    </span>
                  )}
                </div>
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
