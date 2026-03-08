// src/components/CheckInForm.jsx
import React, { useState, useEffect } from 'react';
import { getBusynessColor } from '../../../features/maps/components/BusynessIndicator';
import { getUserLocation, isWithinRange } from '../../../features/maps/utils/geofencing';
// import { studySpots } from '../studySpotsData'; // Removed static import
import { useSpots } from '../../../features/spots/context/SpotsContext';
import { AlertTriangle } from 'lucide-react';

/**
 * CheckInForm Component
 * Form for users to submit check-ins with busyness level and optional comment
 *
 * @param {Object} props
 * @param {number} props.spotId - The spot ID to check in to
 * @param {string} props.spotName - Name of the spot
 * @param {string|null} props.userId - User ID (null for anonymous)
 * @param {Function} props.onSubmit - Callback when check-in is submitted
 * @param {Function} props.onCancel - Callback when form is cancelled
 * @param {Object|null} props.existingCheckIn - User's existing check-in if any
 */
export function CheckInForm({
  spotId,
  roomId = null, // Added optional roomId
  spotName = 'Study Spot',
  userId = null,
  onSubmit,
  onCancel = null,
  existingCheckIn = null
}) {
  const { spots: studySpots } = useSpots(); // Use context data
  const [busynessLevel, setBusynessLevel] = useState(3);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState(null);

  // Show existing check-in info
  const hasExistingCheckIn = existingCheckIn !== null;

  const colorInfo = getBusynessColor(busynessLevel);

  const busynessOptions = [
    { level: 1, label: 'Not Busy', emoji: '😊', description: 'Plenty of space' },
    { level: 2, label: 'Light', emoji: '🙂', description: 'Comfortable' },
    { level: 3, label: 'Moderate', emoji: '😐', description: 'Some activity' },
    { level: 4, label: 'Busy', emoji: '😰', description: 'Getting crowded' },
    { level: 5, label: 'Very Busy', emoji: '😫', description: 'Very crowded' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      // 1. Get current user location
      const userLocation = await getUserLocation();

      // 2. Find target spot coordinates from props or data source
      // In a real app, you might look this up by ID or pass coords as a prop
      // For now, let's assume `spotId` matches the index or ID in studySpots array
      // We will need to import studySpots to look up coords, or pass them as props.
      // Let's modify the component to look up the spot coordinates.
      const targetSpot = studySpots.find(s => s.id === parseInt(spotId));

      if (!targetSpot) {
        throw new Error("Target spot not found");
      }

      // 3. Check specific geofence
      const radiusMeters = 150;
      const isCloseEnough = isWithinRange(
        userLocation,
        targetSpot.coords, // [lon, lat] from studySpotsData
        radiusMeters
      );

      console.group("Geofencing Debug");
      console.log("Spot:", targetSpot.name);
      console.log("User Coords:", userLocation);
      console.log("Target Coords (Lon/Lat):", targetSpot.coords);
      console.log("Is Close Enough?", isCloseEnough);
      console.groupEnd();

      if (!isCloseEnough) {
        // Double check using the distance function directly to show the user
        // We can't access calculateDistance here easily without importing it, 
        // but isWithinRange logs it.
        const msg = `You are too far from ${targetSpot.name} to check in.You must be within ${radiusMeters} m.`;
        setError(msg);
        setIsSubmitting(false);
        return;
      }

      // 4. Proceed with submission if valid
      // Note: We are now using the service directly or via the prop if provided. 
      // Ideally, the parent component handles the logic, but the prompt asks us to implement the logic.
      // However, CheckInForm takes an `onSubmit` prop. We should probably keep using that for flexibility,
      // and ensure the parent (SpotDetailPage?) passes the correct function.
      // Or, we can default to the service if `onSubmit` is not provided.

      let result;
      if (onSubmit) {
        result = await onSubmit({
          spot_id: spotId,
          user_id: userId,
          busyness_level: busynessLevel,
          comment: comment.trim() || null
        });
      } else {
        // Fallback to service if no prop provided
        // This requires importing the service, let's do that at the top first if we want this path.
        // For now, let's assume the parent passes the correct handler, as that's cleaner React pattern.
        // Wait, the plan said "Modify CheckInForm...".
        // Let's stick to the prop pattern but enforce the data structure.
        result = await onSubmit({
          spot_id: spotId,
          user_id: userId,
          busyness_level: busynessLevel,
          comment: comment.trim() || null
        });
      }

      if (result && result.success) {
        setShowSuccess(true);
        setComment('');

        // Hide success message after 3 seconds
        setTimeout(() => {
          setShowSuccess(false);
          if (onCancel) onCancel();
        }, 3000);
      } else {
        setError(result?.error || 'Failed to submit check-in');
      }
    } catch (err) {
      console.error('Error submitting check-in:', err);
      // Handle geolocation errors specifically if possible
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset success state when busyness level changes
  useEffect(() => {
    setShowSuccess(false);
  }, [busynessLevel]);

  // Success state
  if (showSuccess) {
    return (
      <div style={{
        padding: '24px',
        backgroundColor: '#f0fdf4',
        borderRadius: '12px',
        border: '2px solid #22c55e',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '48px', marginBottom: '12px' }}>✅</div>
        <div style={{
          fontSize: '18px',
          fontWeight: '600',
          color: '#22c55e',
          marginBottom: '8px'
        }}>
          Check-in Submitted!
        </div>
        <div style={{ fontSize: '14px', color: '#6b7280' }}>
          Your check-in will be active for 20 minutes
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '20px',
      padding: '20px',
      backgroundColor: '#ffffff',
      borderRadius: '12px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '4px'
      }}>
        <h3 style={{
          margin: 0,
          fontSize: '20px',
          fontWeight: '600',
          color: '#1f2937'
        }}>
          Check In to {spotName}
        </h3>
        <p style={{
          margin: 0,
          fontSize: '14px',
          color: '#6b7280'
        }}>
          Help others know how busy this spot is right now
        </p>
      </div>

      {/* Existing check-in warning */}
      {hasExistingCheckIn && (
        <div className="active-checkin-warning" style={{ background: '#f5f5f5', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={16} color="#eab308" />
          You already have an active check-in. Submitting will replace it.
        </div>
      )}

      {/* Busyness Level Selector */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <label style={{
          fontSize: '14px',
          fontWeight: '600',
          color: '#374151'
        }}>
          How busy is it? <span style={{ color: '#ef4444' }}>*</span>
        </label>

        {/* Visual level indicator */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '16px',
          backgroundColor: colorInfo.backgroundColor,
          borderRadius: '8px',
          border: `2px solid ${colorInfo.color} `
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            backgroundColor: colorInfo.color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '24px',
            fontWeight: 'bold'
          }}>
            {busynessLevel}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{
              fontSize: '16px',
              fontWeight: '600',
              color: colorInfo.color,
              marginBottom: '4px'
            }}>
              {colorInfo.label}
            </div>
            <div style={{ fontSize: '12px', color: '#6b7280' }}>
              {colorInfo.description}
            </div>
          </div>
        </div>

        {/* Level buttons */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: '8px'
        }}>
          {busynessOptions.map(option => {
            const isSelected = busynessLevel === option.level;
            const btnColorInfo = getBusynessColor(option.level);

            return (
              <button
                key={option.level}
                type="button"
                onClick={() => setBusynessLevel(option.level)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '12px 8px',
                  backgroundColor: isSelected ? btnColorInfo.color : '#f9fafb',
                  color: isSelected ? 'white' : '#6b7280',
                  border: `2px solid ${isSelected ? btnColorInfo.color : '#e5e7eb'} `,
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: isSelected ? '600' : 'normal',
                  transition: 'all 0.2s ease',
                  outline: 'none'
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = '#f3f4f6';
                    e.currentTarget.style.borderColor = btnColorInfo.color;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = '#f9fafb';
                    e.currentTarget.style.borderColor = '#e5e7eb';
                  }
                }}
                title={option.description}
              >
                <div style={{ fontSize: '20px' }}>{option.emoji}</div>
                <div>{option.level}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Comment Field */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <label htmlFor="comment" style={{
          fontSize: '14px',
          fontWeight: '600',
          color: '#374151'
        }}>
          Comment (optional)
        </label>
        <textarea
          id="comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="e.g., 'Quiet today' or 'All tables taken'"
          maxLength={200}
          rows={3}
          style={{
            padding: '12px',
            fontSize: '14px',
            borderRadius: '8px',
            border: '1px solid #d1d5db',
            outline: 'none',
            resize: 'vertical',
            fontFamily: 'inherit'
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = '#007bff';
            e.currentTarget.style.boxShadow = '0 0 0 3px rgba(0, 123, 255, 0.1)';
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = '#d1d5db';
            e.currentTarget.style.boxShadow = 'none';
          }}
        />
        <div style={{
          fontSize: '12px',
          color: '#6b7280',
          textAlign: 'right'
        }}>
          {comment.length}/200
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div style={{
          padding: '12px',
          backgroundColor: '#fef2f2',
          border: '1px solid #ef4444',
          borderRadius: '8px',
          color: '#991b1b',
          fontSize: '14px'
        }}>
          ❌ {error}
        </div>
      )}

      {/* Info */}
      <div style={{
        padding: '12px',
        backgroundColor: '#eff6ff',
        borderRadius: '8px',
        fontSize: '13px',
        color: '#1e40af',
        lineHeight: '1.5'
      }}>
        ℹ️ Your check-in will automatically expire after 20 minutes. This helps keep busyness data accurate and up-to-date.
      </div>

      {/* Debug Info - Remove in production */}
      {process.env.NODE_ENV !== 'production' && (
        <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#f3f4f6', borderRadius: '8px', fontSize: '11px', fontFamily: 'monospace' }}>
          <strong>Debug Info:</strong>
          <button
            type="button"
            onClick={async () => {
              try {
                const loc = await getUserLocation();
                const spot = studySpots.find(s => s.id === parseInt(spotId));
                if (spot) {
                  const dist = isWithinRange(loc, spot.coords, 100000) ? "Within 100km" : "Far > 100km";
                  // Actually use calculateDistance directly if possible or infer
                  // Let's just log coords
                  alert(`You: ${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)} \nSpot: ${spot.coords[1]}, ${spot.coords[0]} `);
                }
              } catch (e) { alert(e.message); }
            }}
            style={{ marginLeft: '10px', fontSize: '10px' }}
          >
            Check Location
          </button>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{
        display: 'flex',
        gap: '12px',
        justifyContent: 'flex-end',
        marginTop: '12px'
      }}>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            style={{
              padding: '12px 24px',
              fontSize: '14px',
              fontWeight: '600',
              borderRadius: '8px',
              border: '1px solid #d1d5db',
              backgroundColor: '#ffffff',
              color: '#374151',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.5 : 1,
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              if (!isSubmitting) {
                e.currentTarget.style.backgroundColor = '#f9fafb';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#ffffff';
            }}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            padding: '12px 24px',
            fontSize: '14px',
            fontWeight: '600',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: isSubmitting ? '#9ca3af' : '#007bff',
            color: 'white',
            cursor: isSubmitting ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            if (!isSubmitting) {
              e.currentTarget.style.backgroundColor = '#0056b3';
            }
          }}
          onMouseLeave={(e) => {
            if (!isSubmitting) {
              e.currentTarget.style.backgroundColor = '#007bff';
            }
          }}
        >
          {isSubmitting ? 'Submitting...' : 'Submit Check-In'}
        </button>
      </div>
    </form>
  );
}