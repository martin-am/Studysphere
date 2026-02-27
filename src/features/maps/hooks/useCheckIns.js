// src/hooks/useCheckIns.js
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../supabaseClient';

/**
 * Custom hook for managing check-ins with automatic expiration handling
 * @param {number|null} spotId - The spot ID to fetch check-ins for (null = all spots)
 * @param {number} pollInterval - How often to refresh data in milliseconds (default: 10000 = 10s)
 * @returns {Object} Check-in data and methods
 */
export function useCheckIns(spotId = null, pollInterval = 10000) {
  const [checkIns, setCheckIns] = useState([]);
  const [busynessLevel, setBusynessLevel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  /**
   * Calculate aggregate busyness from active check-ins
   * @param {Array} activeCheckIns - Array of check-in objects
   * @returns {number|null} Average busyness (1-5) or null if no data
   */
  const calculateBusyness = useCallback((activeCheckIns) => {
    if (!activeCheckIns || activeCheckIns.length === 0) {
      return null;
    }

    // Simple average of all active check-in levels
    const sum = activeCheckIns.reduce((acc, checkIn) => acc + checkIn.busyness_level, 0);
    const average = sum / activeCheckIns.length;

    return Math.round(average * 10) / 10; // Round to 1 decimal place
  }, []);

  /**
   * Filter out expired check-ins (older than 20 minutes)
   * @param {Array} allCheckIns - All check-ins to filter
   * @returns {Array} Only active check-ins
   */
  const filterActiveCheckIns = useCallback((allCheckIns) => {
    const now = Date.now();
    const EXPIRY_MS = 20 * 60 * 1000; // 20 minutes in milliseconds

    return allCheckIns.filter(checkIn => {
      const checkInTime = new Date(checkIn.timestamp).getTime();
      return (now - checkInTime) < EXPIRY_MS;
    });
  }, []);

  /**
   * Fetch check-ins for a specific spot
   */
  const fetchSpotCheckIns = useCallback(async (targetSpotId) => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: rpcError } = await supabase
        .rpc('get_active_checkins', { p_spot_id: targetSpotId });

      if (rpcError) {
        console.error('Error fetching check-ins:', rpcError);
        setError(rpcError.message);
        return;
      }

      const activeCheckIns = filterActiveCheckIns(data || []);
      setCheckIns(activeCheckIns);
      setBusynessLevel(calculateBusyness(activeCheckIns));
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Unexpected error fetching check-ins:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterActiveCheckIns, calculateBusyness]);

  /**
   * Fetch busyness for all spots
   */
  const fetchAllSpotsBusyness = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: rpcError } = await supabase
        .rpc('get_all_spots_busyness');

      if (rpcError) {
        console.error('Error fetching all spots busyness:', rpcError);
        setError(rpcError.message);
        return;
      }

      // Convert to a map for easy lookup: { spotId: { avgBusyness, count, lastUpdated } }
      const busynessMap = {};
      (data || []).forEach(spot => {
        busynessMap[spot.spot_id] = {
          avgBusyness: parseFloat(spot.avg_busyness),
          activeCount: parseInt(spot.active_checkin_count),
          lastUpdated: new Date(spot.last_updated)
        };
      });

      setCheckIns(busynessMap);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Unexpected error fetching all spots busyness:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Submit a new check-in
   * @param {Object} checkInData - { spot_id, user_id, busyness_level, comment }
   * @returns {Promise<Object>} The created check-in or error
   */
  const submitCheckIn = useCallback(async (checkInData) => {
    try {
      const { data, error: insertError } = await supabase
        .from('spot_checkins')
        .insert({
          spot_id: checkInData.spot_id,
          user_id: checkInData.user_id || null,
          busyness_level: checkInData.busyness_level,
          comment: checkInData.comment || null
        })
        .select()
        .single();

      if (insertError) {
        console.error('Error submitting check-in:', insertError);
        throw insertError;
      }

      // Immediately refresh data after submission
      if (spotId) {
        await fetchSpotCheckIns(spotId);
      } else {
        await fetchAllSpotsBusyness();
      }

      return { success: true, data };
    } catch (err) {
      console.error('Error in submitCheckIn:', err);
      return { success: false, error: err.message };
    }
  }, [spotId, fetchSpotCheckIns, fetchAllSpotsBusyness]);

  /**
   * Get user's most recent check-in for a spot
   * @param {number} targetSpotId - Spot ID
   * @param {string} userId - User ID
   * @returns {Promise<Object|null>} User's active check-in or null
   */
  const getUserCheckIn = useCallback(async (targetSpotId, userId) => {
    if (!userId) return null;

    try {
      const twentyMinutesAgo = new Date(Date.now() - 20 * 60 * 1000).toISOString();

      const { data, error: queryError } = await supabase
        .from('spot_checkins')
        .select('*')
        .eq('spot_id', targetSpotId)
        .eq('user_id', userId)
        .gte('timestamp', twentyMinutesAgo)
        .order('timestamp', { ascending: false })
        .limit(1);

      if (queryError) {
        console.error('Error fetching user check-in:', queryError);
        return null;
      }

      return data && data.length > 0 ? data[0] : null;
    } catch (err) {
      console.error('Error in getUserCheckIn:', err);
      return null;
    }
  }, []);

  /**
   * Refresh check-ins manually
   */
  const refresh = useCallback(() => {
    if (spotId !== null) {
      fetchSpotCheckIns(spotId);
    } else {
      fetchAllSpotsBusyness();
    }
  }, [spotId, fetchSpotCheckIns, fetchAllSpotsBusyness]);

  // Initial fetch and polling
  useEffect(() => {
    // Initial fetch
    if (spotId !== null) {
      fetchSpotCheckIns(spotId);
    } else {
      fetchAllSpotsBusyness();
    }

    // Set up polling interval
    const intervalId = setInterval(() => {
      if (spotId !== null) {
        fetchSpotCheckIns(spotId);
      } else {
        fetchAllSpotsBusyness();
      }
    }, pollInterval);

    return () => clearInterval(intervalId);
  }, [spotId, pollInterval, fetchSpotCheckIns, fetchAllSpotsBusyness]);

  // Re-filter check-ins every minute to remove expired ones
  useEffect(() => {
    if (!Array.isArray(checkIns)) return;

    const cleanupInterval = setInterval(() => {
      const activeCheckIns = filterActiveCheckIns(checkIns);
      if (activeCheckIns.length !== checkIns.length) {
        setCheckIns(activeCheckIns);
        setBusynessLevel(calculateBusyness(activeCheckIns));
      }
    }, 60000); // Check every minute

    return () => clearInterval(cleanupInterval);
  }, [checkIns, filterActiveCheckIns, calculateBusyness]);

  return {
    checkIns,
    busynessLevel,
    loading,
    error,
    lastUpdated,
    submitCheckIn,
    getUserCheckIn,
    refresh
  };
}
