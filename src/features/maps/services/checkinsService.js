// src/services/checkinsService.js
import { supabase } from '../../../supabaseClient';
import { getCurrentUser } from '../../../services/authService';

// Create a check-in
export async function createCheckIn({ spotId, busynessLevel, comment }) {
  // 1. Get logged-in user (auth.uid())
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('You must be logged in to check in.');
  }

  // 2. Insert row into spot_checkins
  const { data, error } = await supabase.from('spot_checkins').insert({
    spot_id: spotId,
    user_id: user.id,          // MUST match auth.uid() for RLS
    busyness_level: busynessLevel,
    comment: comment ?? null,
    // created_at can use DEFAULT now() if you set that in DB
  });

  if (error) {
    console.error('Error creating check-in:', error);
    throw error;
  }

  return data;
}
