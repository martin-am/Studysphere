// src/hooks/useBusynessTimer.js
import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook for managing countdown timers and expiration warnings
 * @param {Array} checkIns - Array of check-in objects with timestamp field
 * @param {number} expiryMinutes - Minutes until check-in expires (default: 20)
 * @returns {Object} Timer data and utilities
 */
export function useBusynessTimer(checkIns = [], expiryMinutes = 20) {
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [oldestCheckIn, setOldestCheckIn] = useState(null);
  const [isExpiringSoon, setIsExpiringSoon] = useState(false);

  const EXPIRY_MS = expiryMinutes * 60 * 1000;
  const WARNING_THRESHOLD_MS = 2 * 60 * 1000; // Warn when < 2 minutes remaining

  /**
   * Calculate time remaining for a check-in
   * @param {string} timestamp - ISO timestamp
   * @returns {number} Milliseconds remaining (0 if expired)
   */
  const calculateTimeRemaining = useCallback((timestamp) => {
    const checkInTime = new Date(timestamp).getTime();
    const elapsed = Date.now() - checkInTime;
    const remaining = EXPIRY_MS - elapsed;
    return Math.max(0, remaining);
  }, [EXPIRY_MS]);

  /**
   * Format milliseconds into human-readable string
   * @param {number} ms - Milliseconds
   * @returns {string} Formatted time (e.g., "15m 30s", "2m", "30s")
   */
  const formatTimeRemaining = useCallback((ms) => {
    if (ms <= 0) return 'Expired';

    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    if (minutes > 0) {
      return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
    }
    return `${seconds}s`;
  }, []);

  /**
   * Get detailed time breakdown
   * @param {number} ms - Milliseconds
   * @returns {Object} { minutes, seconds, formatted }
   */
  const getTimeBreakdown = useCallback((ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return {
      minutes,
      seconds,
      totalSeconds,
      formatted: formatTimeRemaining(ms)
    };
  }, [formatTimeRemaining]);

  /**
   * Find the oldest (soonest to expire) check-in
   */
  const findOldestCheckIn = useCallback(() => {
    if (!checkIns || checkIns.length === 0) {
      return null;
    }

    // Find check-in with earliest timestamp
    return checkIns.reduce((oldest, current) => {
      if (!oldest) return current;
      const oldestTime = new Date(oldest.timestamp).getTime();
      const currentTime = new Date(current.timestamp).getTime();
      return currentTime < oldestTime ? current : oldest;
    }, null);
  }, [checkIns]);

  /**
   * Get time until next check-in expires
   * @returns {Object|null} { checkIn, timeRemaining, formatted, isExpiringSoon }
   */
  const getNextExpiry = useCallback(() => {
    const oldest = findOldestCheckIn();
    if (!oldest) return null;

    const remaining = calculateTimeRemaining(oldest.timestamp);
    const isExpiring = remaining < WARNING_THRESHOLD_MS && remaining > 0;

    return {
      checkIn: oldest,
      timeRemaining: remaining,
      formatted: formatTimeRemaining(remaining),
      isExpiringSoon: isExpiring
    };
  }, [findOldestCheckIn, calculateTimeRemaining, formatTimeRemaining, WARNING_THRESHOLD_MS]);

  /**
   * Get expiry info for all check-ins
   * @returns {Array} Array of { checkIn, timeRemaining, formatted, isExpiringSoon }
   */
  const getAllExpiryInfo = useCallback(() => {
    if (!checkIns || checkIns.length === 0) return [];

    return checkIns.map(checkIn => {
      const remaining = calculateTimeRemaining(checkIn.timestamp);
      const isExpiring = remaining < WARNING_THRESHOLD_MS && remaining > 0;

      return {
        checkIn,
        timeRemaining: remaining,
        formatted: formatTimeRemaining(remaining),
        breakdown: getTimeBreakdown(remaining),
        isExpiringSoon: isExpiring
      };
    }).sort((a, b) => a.timeRemaining - b.timeRemaining); // Oldest first
  }, [checkIns, calculateTimeRemaining, formatTimeRemaining, getTimeBreakdown, WARNING_THRESHOLD_MS]);

  /**
   * Check if a specific timestamp is expired
   * @param {string} timestamp - ISO timestamp
   * @returns {boolean}
   */
  const isExpired = useCallback((timestamp) => {
    return calculateTimeRemaining(timestamp) === 0;
  }, [calculateTimeRemaining]);

  /**
   * Get percentage of time elapsed (0-100)
   * @param {string} timestamp - ISO timestamp
   * @returns {number} Percentage (0-100)
   */
  const getPercentageElapsed = useCallback((timestamp) => {
    const remaining = calculateTimeRemaining(timestamp);
    const elapsed = EXPIRY_MS - remaining;
    return Math.min(100, Math.max(0, (elapsed / EXPIRY_MS) * 100));
  }, [calculateTimeRemaining, EXPIRY_MS]);

  // Update timer state every second
  useEffect(() => {
    const updateTimer = () => {
      const oldest = findOldestCheckIn();
      setOldestCheckIn(oldest);

      if (oldest) {
        const remaining = calculateTimeRemaining(oldest.timestamp);
        setTimeRemaining(remaining);
        setIsExpiringSoon(remaining < WARNING_THRESHOLD_MS && remaining > 0);
      } else {
        setTimeRemaining(null);
        setIsExpiringSoon(false);
      }
    };

    // Initial update
    updateTimer();

    // Update every second
    const intervalId = setInterval(updateTimer, 1000);

    return () => clearInterval(intervalId);
  }, [checkIns, findOldestCheckIn, calculateTimeRemaining, WARNING_THRESHOLD_MS]);

  return {
    // State
    timeRemaining,
    oldestCheckIn,
    isExpiringSoon,

    // Methods
    formatTimeRemaining,
    getTimeBreakdown,
    getNextExpiry,
    getAllExpiryInfo,
    isExpired,
    getPercentageElapsed,
    calculateTimeRemaining
  };
}
