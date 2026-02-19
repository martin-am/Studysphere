import { supabase } from '../supabaseClient';

export async function getSpots() {
  // Fetch spots with their rooms (only need ratings)
  const { data, error } = await supabase
    .from('spots')
    .select(`
      spot_id, 
      name, 
      name_short, 
      latitude, 
      longitude, 
      image_url, 
      description, 
      amenities,
      total_floors,
      has_basement,
      rooms (
        avg_rating,
        review_count,
        capacity
      )
    `)
    .order('name', { ascending: true });

  if (error) {
    console.error('Error fetching spots:', error);
    throw error;
  }

  // Busyness data is now fetched separately in fetchBusynessData
  // We initialize with 0 here, or we can fetch it once if we want to keep getSpots self-contained for initial load.
  // For Real-time refactor, we will rely on converting getSpots to return raw data, 
  // and let the Context merge it. OR we can keep getSpots as is for initial load, 
  // and let Context override it. Let's keep getSpots robust for now.

  let busynessMap = {};
  if (true) {
    const data = await fetchBusynessData();
    busynessMap = data;
  }

  // Transform to match the app's internal format
  return data.map(spot => {
    // Calculate aggregate rating from rooms
    let totalRating = 0;
    let totalReviews = 0;
    let totalCapacity = 0;

    if (spot.rooms && spot.rooms.length > 0) {
      spot.rooms.forEach(room => {
        if (room.review_count > 0) {
          totalRating += (room.avg_rating * room.review_count);
          totalReviews += room.review_count;
        }
        // Sum capacity if available, else assume default
        totalCapacity += (room.capacity || 20);
      });
    }

    // Default capacity for whole building if no rooms defined or small
    if (totalCapacity < 20) totalCapacity = 50;

    const avgRating = totalReviews > 0 ? (totalRating / totalReviews) : 0;

    // Calculate Busyness Percentage
    // Score is (checkins * 1.5 + nearby). 
    // If score = capacity, then 100% busy.
    const score = busynessMap[spot.spot_id] || 0;
    const busynessPct = Math.round((Number(score) / totalCapacity) * 100);

    return {
      id: spot.spot_id,
      name: spot.name,
      nameShort: spot.name_short,
      coords: [spot.longitude, spot.latitude],
      imageUrl: spot.image_url,
      amenities: spot.amenities || {},
      description: spot.description,
      totalFloors: spot.total_floors || 1, // Default to 1 if not set
      has_basement: spot.has_basement,
      avgRating: Number(avgRating.toFixed(1)), // Add calculated rating
      reviewCount: totalReviews,
      busynessPercentage: busynessPct,
      capacity: totalCapacity
    };
  });
}

// New function to replace buildingDetails usage
export async function getSpotDetails(spotId) {
  // Fetch spot data
  const { data: spot, error: spotError } = await supabase
    .from('spots')
    .select('*')
    .eq('spot_id', spotId)
    .single();

  if (spotError) throw spotError;

  // Fetch rooms for this spot
  const { data: rooms, error: roomsError } = await supabase
    .from('rooms')
    .select(`
      *,
      reviews:reviews(*)
    `)
    .eq('spot_id', spotId);

  if (roomsError) throw roomsError;

  // Transform to match the nested structure expected by component
  // Structure: Building -> Floors -> Rooms(Spots)

  // Group rooms by floor_level
  const floorsMap = {};

  // Initialize floors based on total_floors
  const totalFloors = spot.total_floors || 1; // Default to 1 if not set
  for (let i = 1; i <= totalFloors; i++) {
    const floorStr = i.toString();
    floorsMap[floorStr] = {
      floorNumber: i,
      floorName: `Floor ${i}`,
      spots: []
    };
  }

  // Prepend Basement if exists
  if (spot.has_basement) {
    floorsMap['0'] = {
      floorNumber: 0,
      floorName: 'Basement',
      spots: []
    };
  }

  rooms.forEach(room => {
    const floorNum = room.floor_level || '1';

    // If we receive a room on a floor > totalFloors (e.g. valid DB data but old spot schema), handles gracefully
    if (!floorsMap[floorNum]) {
      floorsMap[floorNum] = {
        floorNumber: parseInt(floorNum) || 0, // Fallback
        floorName: `Floor ${floorNum}`,
        spots: []
      };
    }

    // Transform room to "spot" (naming confusion in legacy code: rooms were called spots in detailedSpotsData)
    const transformedRoom = {
      id: room.room_id,
      name: room.name,
      description: room.description,
      images: room.image_url ? [room.image_url] : [],
      capacity: room.capacity,
      currentOccupancy: 0, // Mock or fetch real-time
      outlets: 100, // Mock or fetch
      noiseLevel: room.noise_level === 'quiet' ? 1 : room.noise_level === 'moderate' ? 3 : 5,
      lighting: 4, // Mock
      wifiSpeed: 4.5, // Mock
      amenities: room.amenities || [],
      tags: room.tags || [],
      reviews: room.reviews || []
    };

    floorsMap[floorNum].spots.push(transformedRoom);
  });

  const floors = Object.values(floorsMap).sort((a, b) => a.floorNumber - b.floorNumber);

  return {
    id: spot.spot_id,
    name: spot.name,
    floors: floors
  };
}


export async function fetchBusynessData() {
  const { data: busynessData, error } = await supabase.rpc('get_spots_busyness');
  const busynessMap = {};

  if (busynessData && !error) {
    busynessData.forEach(row => {
      busynessMap[row.spot_id] = row.total_score;
    });
  }
  return busynessMap;
}
