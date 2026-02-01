import { supabase } from '../supabaseClient';

export async function getSpots() {
  const { data, error } = await supabase
    .from('spots')
    .select('spot_id, name, latitude, longitude, image_url, description')
    .order('name', { ascending: true });

  if (error) {
    console.error('Error fetching spots:', error);
    throw error;
  }
  return data;
}

export async function getRoomsForSpot(spotId) {
  const { data, error } = await supabase
    .from('rooms')
    .select('room_id, name, floor_level, has_wifi, has_outlets, noise_level, capacity')
    .eq('spot_id', spotId)
    .order('floor_level', { ascending: true, nullsFirst: false });

  if (error) {
    console.error('Error fetching rooms:', error);
    throw error;
  }
  return data;
}
