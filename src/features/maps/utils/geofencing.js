/**
 * Calculates the great-circle distance between two points on the Earth's surface
 * using the Haversine formula.
 * @param {number} lat1 - Latitude of point 1
 * @param {number} lon1 - Longitude of point 1
 * @param {number} lat2 - Latitude of point 2
 * @param {number} lon2 - Longitude of point 2
 * @returns {number} Distance in meters
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
        Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
        Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
}

/**
 * Checks if a user is within a specified range of a target location.
 * @param {Object} userCoords - { latitude, longitude }
 * @param {Object} targetCoords - { latitude, longitude } or [lat, lon] array
 * @param {number} radiusMeters - Max allowed distance in meters (default 100)
 * @returns {boolean} True if within range
 */
export function isWithinRange(userCoords, targetCoords, radiusMeters = 100) {
    if (!userCoords || !targetCoords) return false;

    let targetLat, targetLon;

    // Handle array format [lat, lon] or object { latitude, longitude }
    if (Array.isArray(targetCoords)) {
        targetLat = targetCoords[0]; // Assuming [lon, lat] format from some GeoJSON? Standard is usually [lat, lon] but check data.
        // WAIT: studySpotsData.js has coords: [-72.2516, 41.8066] which is [Longitude, Latitude] (standard GeoJSON/Mapbox)
        // BUT we need to be careful. Let's assume the input `targetCoords` matches the format in `studySpotsData.js`
        // In `studySpotsData.js`: coords: [-72.2516, 41.8066] (Lon, Lat)
        // Let's verify this assumption.
        targetLat = targetCoords[1];
        targetLon = targetCoords[0];
    } else {
        targetLat = targetCoords.latitude;
        targetLon = targetCoords.longitude;
    }

    const distance = calculateDistance(
        userCoords.latitude,
        userCoords.longitude,
        targetLat,
        targetLon
    );

    console.log(`Geofence Check: Distance is ${Math.round(distance)}m. Allowed: ${radiusMeters}m`);
    return distance <= radiusMeters;
}

export function getUserLocation() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error("Geolocation is not supported by your browser"));
            return;
        }

        const options = {
            enableHighAccuracy: true,
            timeout: 20000, // Increased to 20 seconds
            maximumAge: 5000 // Accept cached location up to 5 seconds old
        };

        const success = (position) => {
            resolve({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                accuracy: position.coords.accuracy,
            });
        };

        const error = (err) => {
            // If high accuracy times out, try low accuracy
            if (err.code === err.TIMEOUT && options.enableHighAccuracy) {
                console.warn("High accuracy timed out, trying low accuracy...");
                navigator.geolocation.getCurrentPosition(
                    success,
                    (lowAccErr) => reject(new Error(getErrorMessage(lowAccErr))),
                    { ...options, enableHighAccuracy: false, timeout: 20000 }
                );
                return;
            }
            reject(new Error(getErrorMessage(err)));
        };

        // Helper for error messages
        const getErrorMessage = (err) => {
            switch (err.code) {
                case err.PERMISSION_DENIED:
                    return "Location permission denied. Please enable location services.";
                case err.POSITION_UNAVAILABLE:
                    return "Location information is unavailable.";
                case err.TIMEOUT:
                    return "Location request timed out. Please ensure your GPS is enabled.";
                default:
                    return "Unable to retrieve your location";
            }
        };

        navigator.geolocation.getCurrentPosition(success, error, options);
    });
}
