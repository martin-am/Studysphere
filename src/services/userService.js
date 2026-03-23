// src/services/userService.js
import { supabase } from '../supabaseClient';

/**
 * Fetch a user profile from the public.users table
 * @param {string} userId - The UUID of the user
 * @returns {Promise<object|null>} The user profile object or null
 */
export const getUserProfile = async (userId) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // Record not found
        return null;
      }
      throw error;
    }
    return data;
  } catch (err) {
    console.error('Error fetching user profile:', err);
    return null;
  }
};

/**
 * Update or insert a user profile in the public.users table
 * @param {string} userId - The UUID of the user
 * @param {object} profileData - The data to update (email, display_name, profile_picture_url)
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export const updateUserProfile = async (userId, profileData) => {
  try {
    const { error } = await supabase
      .from('users')
      .upsert({
        user_id: userId,
        ...profileData,
        last_active_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });

    if (error) throw error;
    return { success: true };
  } catch (err) {
    console.error('Error updating user profile:', err);
    return { success: false, error: err.message };
  }
};

/**
 * Check if a username is unique (not taken by another user)
 * @param {string} username - The display name to check
 * @param {string} currentUserId - The UUID of the user performing the check
 * @returns {Promise<boolean>} True if unique, false if already taken
 */
export const isUsernameUnique = async (username, currentUserId) => {
  try {
    // Basic check for empty or default
    if (!username || username === "Anonymous Student" || username === "Anonymous User") return true;

    const { data, error } = await supabase
      .from('users')
      .select('user_id')
      .eq('display_name', username)
      .neq('user_id', currentUserId)
      .maybeSingle();

    if (error) throw error;
    return !data; // Returns true if no other user has this display_name
  } catch (err) {
    console.error('Error checking username uniqueness:', err);
    return false; // Fail safe to not allow edit if check fails
  }
};
/**
 * Generate a unique random username
 * @param {string} userId - The UUID of the user
 * @returns {Promise<string>} A unique username
 */
export const generateRandomUsername = async (userId) => {
  let uniqueName = "";
  let isUnique = false;
  let attempts = 0;
  
  while (!isUnique && attempts < 10) {
    const randomId = Math.floor(1000 + Math.random() * 9000);
    uniqueName = `SphereUser_${randomId}`;
    isUnique = await isUsernameUnique(uniqueName, userId);
    attempts++;
  }
  
  return uniqueName || `SphereUser_${Date.now().toString().slice(-4)}`;
};
