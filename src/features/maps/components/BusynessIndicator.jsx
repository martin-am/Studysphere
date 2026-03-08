import React from 'react';
import { Clock, Timer, AlertTriangle } from 'lucide-react';

/**
 * Get busyness color based on level
 * @param {number|null} level - Busyness level (1-5) or null
 * @returns {Object} { color, backgroundColor, label }
 */
export const getBusynessColor = (level) => {
  if (level === null || level === undefined) {
    return {
      color: '#6b7280',
      backgroundColor: '#f3f4f6',
      label: 'No Data',
      description: 'No recent check-ins'
    };
  }

  // Round to nearest integer for color selection
  const roundedLevel = Math.round(level);

  switch (roundedLevel) {
    case 1:
      return {
        color: '#22c55e',
        backgroundColor: '#f0fdf4',
        label: 'Not Busy',
        description: '0-30% capacity'
      };
    case 2:
      return {
        color: '#84cc16',
        backgroundColor: '#f7fee7',
        label: 'Light',
        description: '31-45% capacity'
      };
    case 3:
      return {
        color: '#eab308',
        backgroundColor: '#fefce8',
        label: 'Moderate',
        description: '46-60% capacity'
      };
    case 4:
      return {
        color: '#f59e0b',
        backgroundColor: '#fffbeb',
        label: 'Busy',
        description: '61-90% capacity'
      };
    case 5:
      return {
        color: '#ef4444',
        backgroundColor: '#fef2f2',
        label: 'Very Busy',
        description: '91-100% capacity'
      };
    default:
      return {
        color: '#6b7280',
        backgroundColor: '#f3f4f6',
        label: 'Unknown',
        description: 'Invalid data'
      };
  }
};

/**
 * BusynessIndicator Component
 * Displays current busyness level with color-coded visual indicator
 *
 * @param {Object} props
 * @param {number|null} props.busynessLevel - Current busyness level (1-5)
 * @param {number} props.activeCount - Number of active check-ins
 * @param {Date|null} props.lastUpdated - Last update timestamp
 * @param {string|null} props.timeRemaining - Time until oldest check-in expires
 * @param {boolean} props.isExpiringSoon - Warning flag for expiring soon
 * @param {boolean} props.compact - Compact display mode
 * @param {boolean} props.showDetails - Show detailed information
 * @param {Function} props.onClick - Click handler
 */
export function BusynessIndicator({
  busynessLevel = null,
  activeCount = 0,
  lastUpdated = null,
  timeRemaining = null,
  isExpiringSoon = false,
  compact = false,
  showDetails = true,
  onClick = null
}) {
  const colorInfo = getBusynessColor(busynessLevel);

  // Calculate seconds since last update
  const getSecondsSinceUpdate = () => {
    if (!lastUpdated) return null;
    return Math.floor((Date.now() - new Date(lastUpdated).getTime()) / 1000);
  };

  const secondsSinceUpdate = getSecondsSinceUpdate();

  // Compact mode - just a colored circle with number
  if (compact) {
    return (
      <div
        onClick={onClick}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          backgroundColor: colorInfo.color,
          color: 'white',
          fontSize: '14px',
          fontWeight: 'bold',
          cursor: onClick ? 'pointer' : 'default',
          boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
        }}
        title={`${colorInfo.label} - ${activeCount} active check-in${activeCount !== 1 ? 's' : ''}`}
      >
        {activeCount > 0 ? activeCount : '–'}
      </div>
    );
  }

  // Full display mode
  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '12px',
        backgroundColor: colorInfo.backgroundColor,
        borderLeft: `4px solid ${colorInfo.color}`,
        borderRadius: '8px',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s ease'
      }}
    >
      {/* Header with level and count */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px'
      }}>
        {/* Color indicator circle */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: colorInfo.color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '18px',
            fontWeight: 'bold',
            boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
          }}>
            {busynessLevel !== null ? busynessLevel.toFixed(1) : '–'}
          </div>

          {/* Label and description */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <div style={{
              fontSize: '16px',
              fontWeight: '600',
              color: colorInfo.color
            }}>
              {colorInfo.label}
            </div>
            {showDetails && (
              <div style={{
                fontSize: '12px',
                color: '#6b7280'
              }}>
                {colorInfo.description}
              </div>
            )}
          </div>
        </div>

        {/* Active count badge */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '2px'
        }}>
          <div style={{
            fontSize: '24px',
            fontWeight: 'bold',
            color: '#1f2937',
            lineHeight: '1'
          }}>
            {activeCount}
          </div>
          <div style={{
            fontSize: '11px',
            color: '#6b7280',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Active
          </div>
        </div>
      </div>

      {/* Details section */}
      {showDetails && (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          paddingTop: '8px',
          borderTop: '1px solid rgba(0,0,0,0.1)'
        }}>
          {/* Last updated */}
          {lastUpdated && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              color: '#6b7280'
            }}>
              <Clock size={16} />
              <span>
                Updated {secondsSinceUpdate !== null && secondsSinceUpdate < 60
                  ? `${secondsSinceUpdate}s ago`
                  : lastUpdated.toLocaleTimeString()}
              </span>
            </div>
          )}

          {/* Time remaining */}
          {timeRemaining && activeCount > 0 && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              color: isExpiringSoon ? '#f59e0b' : '#6b7280',
              fontWeight: isExpiringSoon ? '600' : 'normal'
            }}>
              {isExpiringSoon ? <AlertTriangle size={16} /> : <Timer size={16} />}
              <span>
                {isExpiringSoon ? 'Expiring soon: ' : 'Next expiry: '}
                {timeRemaining}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * SimpleBusynessBar Component
 * Visual bar representation of busyness (similar to existing BusynessBar in SpotsPage)
 *
 * @param {Object} props
 * @param {number|null} props.busynessLevel - Busyness level (1-5)
 * @param {boolean} props.showLabel - Show text label
 * @param {string} props.height - Height of bar (default: 8px)
 */
export function SimpleBusynessBar({ busynessLevel = null, showLabel = true, height = '8px' }) {
  const colorInfo = getBusynessColor(busynessLevel);

  // Convert 1-5 scale to 0-100%
  const percentage = busynessLevel !== null ? (busynessLevel / 5) * 100 : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
      {showLabel && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '12px'
        }}>
          <span style={{ color: colorInfo.color, fontWeight: '600' }}>
            {colorInfo.label}
          </span>
          {busynessLevel !== null && (
            <span style={{ color: '#6b7280' }}>
              {busynessLevel.toFixed(1)}/5
            </span>
          )}
        </div>
      )}
      <div style={{
        width: '100%',
        height: height,
        backgroundColor: '#e5e7eb',
        borderRadius: '999px',
        overflow: 'hidden'
      }}>
        <div style={{
          width: `${percentage}%`,
          height: '100%',
          backgroundColor: colorInfo.color,
          borderRadius: '999px',
          transition: 'width 0.3s ease'
        }} />
      </div>
    </div>
  );
}

/**
 * BusynessBadge Component
 * Small badge for map markers or compact displays
 *
 * @param {Object} props
 * @param {number} props.count - Number to display
 * @param {number|null} props.busynessLevel - Busyness level for color
 */
export function BusynessBadge({ count = 0, busynessLevel = null }) {
  const colorInfo = getBusynessColor(busynessLevel);

  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: '24px',
      height: '24px',
      padding: '0 6px',
      backgroundColor: colorInfo.color,
      color: 'white',
      fontSize: '12px',
      fontWeight: 'bold',
      borderRadius: '12px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
      border: '2px solid white'
    }}>
      {count}
    </div>
  );
}
