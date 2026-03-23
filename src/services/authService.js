// src/services/authService.js
import { supabase } from '../supabaseClient';
import { updateUserProfile } from './userService';

/**
 * Sign up a new user with email and password
 * @param {string} email - User's email
 * @param {string} password - User's password
 * @returns {Promise} Auth response or error
 */
export const signUp = async (email, password) => {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // Trigger migration if old client ID exists
    if (data?.user) {
      const oldClientId = localStorage.getItem('anon_client_uuid');

      // Update local storage so that logout maintains the same UUID and avoids double-counting!
      localStorage.setItem('anon_client_uuid', data.user.id);

      // Create/Update user profile in public.users
      await updateUserProfile(data.user.id, {
        email: data.user.email,
        display_name: "Anonymous Student", // Default name for new users
        role: 'USER'
      });

      if (oldClientId && oldClientId !== data.user.id) {
        try {
          await supabase.rpc('migrate_guest_data', {
            old_client_id: oldClientId,
            new_user_id: data.user.id
          });
        } catch (migrationErr) {
          console.error('Failed to migrate guest data on sign up:', migrationErr);
        }
      }
    }

    return { success: true, data, message: 'Sign up successful! Please check your email to confirm your account.' };
  } catch (err) {
    return { success: false, error: err.message };
  }
};

/**
 * Sign in a user with email and password
 * @param {string} email - User's email
 * @param {string} password - User's password
 * @returns {Promise} Auth response or error
 */
export const signIn = async (email, password) => {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // Save user info to localStorage
    if (data.user) {
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('session', JSON.stringify(data.session));

      // Trigger migration
      const oldClientId = localStorage.getItem('anon_client_uuid');

      // Update local storage so that logout maintains the same UUID and avoids double-counting!
      localStorage.setItem('anon_client_uuid', data.user.id);

      // Sync user profile in public.users (don't overwrite display_name if it exists)
      await updateUserProfile(data.user.id, {
        email: data.user.email
      });

      if (oldClientId && oldClientId !== data.user.id) {
        try {
          await supabase.rpc('migrate_guest_data', {
            old_client_id: oldClientId,
            new_user_id: data.user.id
          });
        } catch (migrationErr) {
          console.error('Failed to migrate guest data on sign in:', migrationErr);
        }
      }
    }

    return { success: true, data, message: 'Signed in successfully!' };
  } catch (err) {
    return { success: false, error: err.message };
  }
};

/**
 * Sign out the current user
 * @returns {Promise} Sign out response or error
 */
export const signOut = async () => {
  try {
    const currentClientId = getAppClientIdSync();

    // Clean up active map pin and checked in state to prevent ghost sessions on logout
    if (currentClientId) {
      try {
        await supabase.from('check_ins')
          .update({ checked_out_at: new Date().toISOString() })
          .eq('client_id', currentClientId)
          .is('checked_out_at', null);

        await supabase.from('live_location_pings')
          .delete()
          .eq('client_id', currentClientId);
      } catch (e) { console.error('Error cleaning up state on logout', e); }
    }

    const { error } = await supabase.auth.signOut();

    if (error) {
      return { success: false, error: error.message };
    }

    // Clear user info from localStorage
    localStorage.removeItem('user');
    localStorage.removeItem('session');

    return { success: true, message: 'Signed out successfully!' };
  } catch (err) {
    return { success: false, error: err.message };
  }
};

/**
 * Get the current authenticated user
 * @returns {Promise} User object or null
 */
export const getCurrentUser = async () => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  } catch (err) {
    console.error('Error getting current user:', err);
    return null;
  }
};

/**
 * Get the current session
 * @returns {Promise} Session object or null
 */
export const getSession = async () => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
  } catch (err) {
    console.error('Error getting session:', err);
    return null;
  }
};

/**
 * Listen to authentication state changes
 * @param {function} callback - Function to call when auth state changes
 * @returns {function} Unsubscribe function
 */
export const onAuthStateChange = (callback) => {
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });

  return subscription;
};

/**
 * Reset password with email
 * @param {string} email - User's email
 * @returns {Promise} Reset response or error
 */
export const resetPassword = async (email) => {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, message: 'Password reset email sent! Check your inbox.' };
  } catch (err) {
    return { success: false, error: err.message };
  }
};

/**
 * Check if a user exists by email using the check_user_exists RPC
 * @param {string} email - User's email
 * @returns {Promise<boolean>} True if user exists, false otherwise
 */
export const checkUserExists = async (email) => {
  try {
    const { data, error } = await supabase.rpc('check_user_exists', {
      lookup_email: email
    });

    if (error) {
      console.error('Error checking user existence:', error);
      return false; // Default to false or handle error appropriately
    }

    return data === true;
  } catch (err) {
    console.error('Error in checkUserExists:', err);
    return false;
  }
};

/**
 * Get the current acting application client ID (either authenticated user ID or anonymous UUID)
 * @returns {string} The UUID to use for database operations
 */
export const getAppClientIdSync = () => {
  // Try to get authenticated user ID first
  try {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      if (user?.id) return user.id;
    }
  } catch (e) {
    // Ignore parse error
  }

  // Fallback to anonymous client ID
  const key = 'anon_client_uuid';
  let clientId = localStorage.getItem(key);
  if (!clientId) {
    clientId = crypto.randomUUID();
    localStorage.setItem(key, clientId);
  }
  return clientId;
};
