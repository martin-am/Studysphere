// src/MapPage.jsx
import { useEffect, useRef, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./index.css";
import { studySpots } from './studySpotsData';
import { supabase } from './supabaseClient';

// Function to generate a standards-compliant UUID or retrieve the existing one.
function getAnonClientId() {
    const key = 'anon_client_uuid';
    let clientId = localStorage.getItem(key);
    
    if (!clientId) {
        // Safely generate UUID using browser's crypto API
        // This is safe because it only runs once per browser/device
        clientId = crypto.randomUUID(); 
        localStorage.setItem(key, clientId);
    }
    return clientId;
}

const MAPTILER_KEY = "kFU6mZVWkRPSa2mW4N5l";
const OPENROUTE_KEY = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImViYTg2OTk2ZjUzZDQxNTY5NGEzNDBlNDVlYmExMTM2IiwiaCI6Im11cm11cjY0In0=";
const UCONN_CENTER = [-72.2530, 41.8077];
const UCONN_BBOX = [-72.275, 41.795, -72.230, 41.820];

export default function MapPage() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const resultMarkersRef = useRef([]);
  const spotMarkersRef = useRef([]);
  const clickMarkerRef = useRef(null);
  const popupRef = useRef(null);
  const userLocationMarkerRef = useRef(null);
  const watchIdRef = useRef(null);
  const [errorMessage, setErrorMessage] = useState("");
  const isNavigatingRef = useRef(false);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [geoPermissionStatus, setGeoPermissionStatus] = useState(null);
  const userLocationRef = useRef(null);
  const lastPingTimeRef = useRef(0);
  const clickTimerRef = useRef(null);

  // --- ADD THESE NEW STATES/REFS/CONSTS ---
    const [anonClientId] = useState(getAnonClientId()); // The persistent anonymous ID (UUID string)
    const [nearbyCounts, setNearbyCounts] = useState({}); // { spotId: count, ... }
    
    const pingerIntervalRef = useRef(null); 
    const updaterIntervalRef = useRef(null); // <-- FIX: Declared here
    
    const COUNT_RADIUS_M = 50; 
    const PING_FREQUENCY_MS = 10000; 
    const DISPLAY_UPDATE_MS = 5000;
    // --- END NEW STATES/REFS/CONSTS ---

  const isUserInteractingRef = useRef(false);
  const [showRecenterButton, setShowRecenterButton] = useState(false);
  const [isAutoPanEnabled, setIsAutoPanEnabled] = useState(true);

  // This ref is correct and necessary
  const isAutoPanEnabledRef = useRef(isAutoPanEnabled);
  useEffect(() => {
    isAutoPanEnabledRef.current = isAutoPanEnabled;
  }, [isAutoPanEnabled]);

  const location = useLocation();
  const navigate = useNavigate();

  // --- UNCHANGED FUNCTIONS ---
  const showErrorMessage = (message) => {
    setErrorMessage(message);
    setTimeout(() => { setErrorMessage(""); }, 3000);
  };
  function escapeHtml(s = "") {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  const createPopup = (lng, lat, title, subtitle) => {
    // 1. Check if the title is valid (not null, not empty, not just a dash)
    const hasValidTitle = title && title.trim() !== "" && title.trim() !== "-";

    // 2. Check if the subtitle is valid
    const hasValidSubtitle = subtitle && subtitle.trim() !== "";

    // 3. Build the HTML parts
    const titleHtml = hasValidTitle
      ? `<strong>${escapeHtml(title)}</strong>`
      : "";

    const subtitleHtml = hasValidSubtitle
      ? `<div style="font-size:12px;color:#333;${hasValidTitle ? 'margin-top:2px;' : ''}">${escapeHtml(subtitle)}</div>`
      : ""; 
    
    // 4. Combined HTML structure with close button
    const html = `<div class="custom-spot-popup custom-click-popup">
                    <div class="popup-html">
                      ${titleHtml}
                      ${subtitleHtml}
                    </div>
                    <button class="custom-popup-close-button maplibregl-popup-close-button">&times;</button>
                  </div>`;

    // 5. Create a standard MapLibre Popup (we will just style it to look custom)
    const popup = new maplibregl.Popup({ offset: 12, closeButton: false }) // closeButton: false lets our custom X handle it
      .setLngLat([lng, lat])
      .setHTML(html);

    // 6. Fix close handler to recognize the custom X button
    popup.on("open", () => {
        // Since we are using MapLibre's default popup, the close button is inside its DOM
        const closeBtn = popup.getElement().querySelector('.custom-popup-close-button');
        if (closeBtn) {
            closeBtn.onclick = () => popup.remove();
        }
    });

    popup.on("close", () => {
      if (popupRef.current === popup && clickMarkerRef.current) {
        clickMarkerRef.current.remove();
        clickMarkerRef.current = null;
      }
      popupRef.current = null;
    });

    return popup;
  };


  // This is all the code you CUT from your map.on("click") handler
  const handleMapClick = async (e) => {
    // If we are navigating from a spot, ignore this click
    document.querySelectorAll('.custom-spot-popup').forEach(p => p.style.display = 'none');
    if (isNavigatingRef.current) {
      return;
    }
    // (This check is now handled in the new listener, but we'll leave it just in case)
    if (e.originalEvent.target.closest('.maplibregl-marker')) {
      return;
    }

    const { lng, lat } = e.lngLat; 
    const map = mapRef.current; // Get map from ref
    if (!map) return;

    // Clear any existing route line
    const routeSource = map.getSource('route');
    if (routeSource) {
      routeSource.setData({
        'type': 'Feature', 'properties': {},
        'geometry': { 'type': 'LineString', 'coordinates': [] }
      });
    }
    
    // Clear any previous 'click' marker or popup
    if (popupRef.current) { popupRef.current.remove(); popupRef.current = null; } 
    if (clickMarkerRef.current) { clickMarkerRef.current.remove(); clickMarkerRef.current = null; }

    // --- Geocoding logic (unchanged) ---
    let nameFromMap = ""; try { const queryPx = 5; const bbox = [ [e.point.x - queryPx, e.point.y - queryPx], [e.point.x + queryPx, e.point.y + queryPx] ]; const features = map.queryRenderedFeatures(bbox); let namedFeature = features.find(f => f.layer.type === 'symbol' && f.properties.name); if (!namedFeature) namedFeature = features.find(f => f.layer.type === 'fill' && f.properties.name); if (namedFeature) nameFromMap = namedFeature.properties.name; } catch (queryErr) { console.warn("queryRenderedFeatures error:", queryErr); }
    const fallbackCoords = `Coords: ${lat.toFixed(5)}, ${lng.toFixed(5)}`; let address = fallbackCoords; let nameFromAPI = ""; const addrUrl = `https://api.maptiler.com/geocoding/${lng},${lat}.json?key=${MAPTILER_KEY}`; const poiUrl = `https://api.maptiler.com/geocoding/${lng},${lat}.json?key=${MAPTILER_KEY}&types=poi&limit=1`; try { const [addrResponse, poiResponse] = await Promise.all([fetch(addrUrl), fetch(poiUrl)]); if (addrResponse.ok) { const addrData = await addrResponse.json(); address = addrData?.features?.[0]?.place_name || fallbackCoords; } if (poiResponse.ok) { const poiData = await poiResponse.json(); nameFromAPI = poiData?.features?.[0]?.text || ""; } } catch (err) { console.error("Reverse geocode error:", err); }
    const buildingName = nameFromAPI || nameFromMap; const title = buildingName ? escapeHtml(buildingName) : escapeHtml(address); const subtitle = buildingName ? escapeHtml(address) : "";
    // --- End Geocoding logic ---

    // Use the createPopup helper (it has the close listener built in)
    popupRef.current = createPopup(lng, lat, title, subtitle); 
    
    // Create the marker and assign it to the ref
    const redMarker = new maplibregl.Marker({ color: "red" }).setLngLat([lng, lat]).addTo(map); 
    clickMarkerRef.current = redMarker; 
    
    // Add the popup to the map
    popupRef.current.addTo(map);
  };
  // --- END OF NEW FUNCTION ---


  // Function to send the user's location to Supabase
  const sendLocationPing = (lng, lat) => {
      // Convert standard JS coordinates to WKT format for PostGIS/GEOGRAPHY type
      const locationWKT = `POINT(${lng} ${lat})`; 
      
      supabase.from('live_location_pings')
          .upsert({
              client_id: anonClientId, 
              current_location: locationWKT,
              last_ping_at: new Date().toISOString()
          })
          .then(({ error }) => {
              if (error) console.error('Database Ping Error:', error);
          });
  };

  // Function to fetch the latest counts from the database
  const fetchAndDisplayCounts = async () => {
      // Call the PostgreSQL function
      const { data, error } = await supabase.rpc('get_nearby_counts', { 
          radius_meters: COUNT_RADIUS_M 
      });

      if (error) {
          console.error("Error fetching counts:", error);
          return;
      }

      if (data) {
          // Convert the array into an object for easy lookup: { spotId: count, ... }
          const counts = data.reduce((acc, item) => {
              acc[item.spot_id_out] = item.nearby_count;
              return acc;
          }, {});
          setNearbyCounts(counts); // Update state to trigger re-render of markers
      }
  };

  // Function to start the location pinger (NEW RESILIENT VERSION)
  const startPinger = () => {
      if (pingerIntervalRef.current) return; 

      const pinger = () => {
          // This is the new "Mouth" logic.
          // 1. Get the last known location from our "Ear".
          const lastKnownLocation = userLocationRef.current;

          // 2. If the "Ear" hasn't found a location yet, just wait.
          if (!lastKnownLocation) {
              console.log("Pinger: Waiting for first location fix...");
              return;
          }

          // 3. We have a location! Send the ping.
          //    This CANNOT fail with a timeout, because it's not asking for GPS.
          //    It just sends the data we already have.
          sendLocationPing(lastKnownLocation.longitude, lastKnownLocation.latitude);
      };
      
      pingerIntervalRef.current = setInterval(pinger, PING_FREQUENCY_MS);
      pinger(); // Run once immediately (it will likely wait for the first fix)
  };


  // Main map initialization and event listeners
  useEffect(() => {
    if (mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: `https://api.maptiler.com/maps/openstreetmap/style.json?key=${MAPTILER_KEY}`,
      center: UCONN_CENTER,
      zoom: 16,
      minZoom: 0,
      maxZoom: 20,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");
    map.dragRotate.disable();
    // try { map.touchZoomRotate.disableRotation(); } catch(e) {} //11/7: enabling rotation by commenting this line out

    // --- THIS IS THE ONLY FUNCTION I CHANGED ---
    const updateRecenterButtonVisibility = () => {
      const userMarker = userLocationMarkerRef.current;
      const map = mapRef.current;

      // Hide if no map or user marker
      if (!userMarker || !map) {
        setShowRecenterButton(false);
        return;
      }

      // NEW LOGIC: Show button if auto-pan is OFF. Hide if ON.
      // This respects your request to show it "even if i just move the map a tiny bit"
      const shouldShow = !isAutoPanEnabledRef.current;
      setShowRecenterButton(shouldShow);
    };
    // --- END OF CHANGE ---

    // Interaction Listeners (Unchanged from last time, this is correct)
    const onInteractionStart = () => {
      isUserInteractingRef.current = true;
      setIsAutoPanEnabled(false); // This stops the pan
    };
    const onInteractionEnd = () => {
      isUserInteractingRef.current = false;
      updateRecenterButtonVisibility(); // This shows the button
    };

    map.on('dragstart', onInteractionStart);
    map.on('touchstart', onInteractionStart);
    map.on('dragend', onInteractionEnd);
    map.on('touchend', onInteractionEnd);

    // moveend Listener (Unchanged from last time, this is correct)
    map.on('moveend', () => {
      updateRecenterButtonVisibility();
    });

    map.on("load", async () => {
      try { map.resize(); } catch (e) {}
      setIsMapLoaded(true);

      
      
      // --- NEW: Check Geolocation permission status ---
      if (navigator.permissions) {
        navigator.permissions.query({ name: 'geolocation' }).then((permissionStatus) => {
          setGeoPermissionStatus(permissionStatus.state); // 'granted', 'denied', or 'prompt'
          permissionStatus.onchange = () => {
            setGeoPermissionStatus(permissionStatus.state); // Listen for future changes
          };
        });
      } else if (navigator.geolocation) {
         // Fallback for older browsers
      	 setGeoPermissionStatus('prompt'); // Assume 'prompt'
      } else {
      	 setGeoPermissionStatus('unsupported'); // No geolocation available
      }
      // --- END NEW ---

      // (The 'if (navigator.geolocation)' block that was here has been moved)

      // --- This block is unchanged ---
      // Add an empty source and layer for drawing the route
      map.addSource('route', {
        'type': 'geojson',
        'data': {
          'type': 'Feature',
          'properties': {},
          'geometry': {
            'type': 'LineString',
            'coordinates': []
          }
        }
      });
      map.addLayer({
        'id': 'route',
        'type': 'line',
        'source': 'route',
        'layout': {
          'line-join': 'round',
          'line-cap': 'round'
        },
        'paint': {
          'line-color': '#007bff', //Map/navigation/directions line: A nice blue
          'line-width': 7,
          'line-opacity': 0.8
        }
      });
      // --- END OF UNCHANGED BLOCK ---

      // --- ADD CUSTOM SPOT MARKERS (WITH INTEGRATED POPUP HTML) ---
      studySpots.forEach(spot => {
        const [lng, lat] = spot.coords;

        // 1. Create the PARENT element for the entire custom marker
        const el = document.createElement('div');
        el.className = 'spot-marker';
        // Add a dataset ID to the parent for easier lookup later
        el.dataset.spotId = spot.id;

        // 2. Create the INNER image element
        const innerEl = document.createElement('div');
        innerEl.className = 'spot-marker-image';
        innerEl.style.backgroundImage = `url(${spot.imageUrl})`;
        el.appendChild(innerEl);

        // 3. Create and append the COUNT BUBBLE
        const countDisplay = document.createElement('div');
        countDisplay.className = 'spot-marker-count';
        countDisplay.dataset.spotId = spot.id; // Also add ID here for consistency
        countDisplay.style.display = 'flex';
        el.appendChild(countDisplay); 

        // 4. Create the CUSTOM POPUP BUBBLE (Initially hidden)
        const customPopupEl = document.createElement('div');
        customPopupEl.className = 'custom-spot-popup';
        customPopupEl.style.display = 'none'; // Initially hidden
        el.appendChild(customPopupEl);

        // 5. Create the MapLibre marker (uses the parent 'el')
        const marker = new maplibregl.Marker({ element: el})
          .setLngLat([lng, lat])
          .addTo(map);

        // 6. Attach the click listener to the entire custom marker element
        el.addEventListener('click', async (e) => {
          e.stopPropagation(); 

        // --- THIS IS THE ONLY CHANGE ---
          // 1. Add the NEW class to the inner image
          innerEl.classList.add('pulse-animation');

          // 2. (CRITICAL) Listen for the animation to end
          innerEl.addEventListener('animationend', () => {
            // 3. Remove the class so it can play again next time
            innerEl.classList.remove('pulse-animation'); // Change 'jitter-animation' to 'pulse-animation'
          }, { once: true }); 
          // --- END OF CHANGE ---
          
          // Clear existing popups/route lines
          document.querySelectorAll('.custom-spot-popup').forEach(p => p.style.display = 'none');
          if (popupRef.current) popupRef.current.remove();
          if (clickMarkerRef.current) clickMarkerRef.current.remove(); 

          const routeSource = map.getSource('route');
          if (routeSource) {
            routeSource.setData({ 'type': 'Feature', 'properties': {}, 'geometry': { 'type': 'LineString', 'coordinates': [] } });
          }

          // Fetch the address for the popup
          let address = `Coords: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
          const addrUrl = `https://api.maptiler.com/geocoding/${lng},${lat}.json?key=${MAPTILER_KEY}`;
          try {
            const addrResponse = await fetch(addrUrl);
            if (addrResponse.ok) {
              const addrData = await addrResponse.json();
              address = addrData?.features?.[0]?.place_name || address;
            }
          } catch (err) {
            console.error("Reverse geocode failed for spot marker:", err);
          }
          const title = spot.name;
          
          // Create the universal popup (it will look custom)
          popupRef.current = createPopup(lng, lat, title, address);
          popupRef.current.addTo(map);

          // Fly to the marker's location
          map.flyTo({ center: [lng, lat], zoom: 16, essential: true });
        });


        // 7. Store the marker
        spotMarkersRef.current.push(marker);
     });
      // --- END CUSTOM SPOT MARKERS ---


    }); // End map.on("load")


    // Map click handler (This is the fixed version)
    // 1. Listen for dblclick to CANCEL the timer
    map.on("dblclick", (e) => {
      if (clickTimerRef.current) {
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
    });

    // 2. Listen for click to START the timer
    map.on("click", (e) => {
      // If a timer is already running, clear it (handles rapid-fire clicks)
      if (clickTimerRef.current) {
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }

      // Start a new timer
      clickTimerRef.current = setTimeout(() => {
        // IMPORTANT: Check if the click was on a marker *before* running.
        // This was in your old handler and must be preserved.
        if (e.originalEvent.target.closest('.maplibregl-marker')) {
            return;
        }

        // Timer finished! It was a single click, so run the logic.
        handleMapClick(e);
      }, 250); // 250ms is a good delay
    });


    // Cleanup function (Unchanged from last time, this is correct)
    return () => {
      if (watchIdRef.current) { navigator.geolocation.clearWatch(watchIdRef.current); }
      if (mapRef.current) { 
        mapRef.current.off('dragstart', onInteractionStart);
        mapRef.current.off('touchstart', onInteractionStart);
        mapRef.current.off('dragend', onInteractionEnd);
        mapRef.current.off('touchend', onInteractionEnd);
        mapRef.current.off('moveend', updateRecenterButtonVisibility); 
        mapRef.current.remove(); 
        mapRef.current = null; }
    };

  }, []);  

  // src/MapPage.jsx

  // --- NEW EFFECT TO START GEOLOCATION (THE BLUE DOT) ---
  useEffect(() => {
    // This function contains the logic to start watching
    const startWatching = () => {
      if (watchIdRef.current) return; // Don't start twice
      
      watchIdRef.current = navigator.geolocation.watchPosition(
        // 1. Make the callback async
        async (position) => {
          const { longitude, latitude } = position.coords; 
          const map = mapRef.current; if (!map) return; 
          const userCoords = [longitude, latitude];
          userLocationRef.current = { longitude, latitude };

          // 2. Add reverse geocoding
          const fallbackAddress = `Coords: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
          let address = fallbackAddress;
          let nameFromAPI = "";
          
          const addrUrl = `https://api.maptiler.com/geocoding/${longitude},${latitude}.json?key=${MAPTILER_KEY}`;
          const poiUrl = `https://api.maptiler.com/geocoding/${longitude},${latitude}.json?key=${MAPTILER_KEY}&types=poi&limit=1`;
          
          try {
            const [addrResponse, poiResponse] = await Promise.all([fetch(addrUrl), fetch(poiUrl)]);
            
            if (addrResponse.ok) {
              const addrData = await addrResponse.json();
              address = addrData?.features?.[0]?.place_name || fallbackAddress;
            }
            if (poiResponse.ok) {
              const poiData = await poiResponse.json();
              nameFromAPI = poiData?.features?.[0]?.text || ""; // 'text' is the POI name
            }
          } catch (err) {
            console.warn("User location reverse geocode error:", err);
          }

          // 3. Apply your custom popup logic
          const finalTitle = "Your Location";
          const hasValidName = nameFromAPI && nameFromAPI.trim() !== "" && !nameFromAPI.startsWith("-");
          
          const subtitleText = hasValidName
            ? escapeHtml(nameFromAPI) 
            : escapeHtml(address);

          // --- THIS IS THE FIX ---
          // Build the final HTML for the popup, now with the 'X' button
          const popupHtml = `<div class="custom-spot-popup custom-click-popup">
                              <div class="popup-html">
                                <strong>${escapeHtml(finalTitle)}</strong>
                                <div style="font-size:12px;color:#333;margin-top:2px;">${subtitleText}</div>
                              </div>
                              <button class="custom-popup-close-button maplibregl-popup-close-button">&times;</button>
                           </div>`;
          // --- END OF FIX ---


          if (!userLocationMarkerRef.current) { 
            // --- THIS IS THE NEW CODE ---
            // 1. Create the invisible parent (MapLibre's anchor)
            const el = document.createElement('div');

            // 2. Create the visible, animated marker
            const innerEl = document.createElement('div');
            innerEl.className = 'custom-user-marker'; // Our new CSS class
            el.appendChild(innerEl);

            // 3. Create the popup (unchanged)
            const userPopup = new maplibregl.Popup({ offset: 25, closeButton: false })
                                  .setHTML(popupHtml); 

            // --- THIS IS THE FIX ---
          	// 4. Add the click handler for the 'X' button
          	userPopup.on("open", () => {
          	  const closeBtn = userPopup.getElement().querySelector('.custom-popup-close-button');
          	  if (closeBtn) {
          	  	closeBtn.onclick = () => userPopup.remove();
          	  }
      	  });
          	// --- END OF FIX ---

            // 4. Create the new marker using our custom 'el'
            userLocationMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'bottom' }) // <-- This is correct
                .setLngLat(userCoords)
                .setPopup(userPopup)
                .addTo(map);
            // --- END OF NEW CODE ---
            
            // 5. Fly to the spot (unchanged)
            if (isAutoPanEnabledRef.current && !location.state?.id) {
              map.flyTo({ center: userCoords, zoom: 17, essential: true });
            }
          }
          else { 
            userLocationMarkerRef.current.setLngLat(userCoords); 
            
            // Update the existing popup's content
            const userPopup = userLocationMarkerRef.current.getPopup();
            if (userPopup) {
              userPopup.setHTML(popupHtml); // Set the new HTML
              userPopup.setLngLat(userCoords); // Keep the popup's position in sync
            }
          }
          
          if (isAutoPanEnabledRef.current && !isUserInteractingRef.current) {
            map.panTo(userCoords);
          }
          
          updateRecenterButtonVisibility();
        },
        (error) => { 
            console.warn(`watchPosition error (${error.code}): ${error.message}`); 
             // If permission is denied, stop everything
             if (error.code === error.PERMISSION_DENIED) {
                if (watchIdRef.current) {
                   navigator.geolocation.clearWatch(watchIdRef.current);
                   watchIdRef.current = null;
                }
             }
        },
        // We use high accuracy for watchPosition to get a smooth blue dot
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 } 
      );
    };

    // --- Geolocation permission logic (unchanged) ---
    if (geoPermissionStatus === 'granted') {
      startWatching();
    } else if (geoPermissionStatus === 'prompt') {
      navigator.geolocation.getCurrentPosition(
        (position) => { startWatching(); },
        (error) => { console.warn(`Initial geolocation error: ${error.message}`); },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }
  }, [geoPermissionStatus, location.state?.id]);

  // --- NEW EFFECT TO HANDLE SPOT NAVIGATION (WITH OPENROUTESERVICE) ---
  useEffect(() => {
    const map = mapRef.current;
    
    // Wait for map, loaded status, permission status, and a spot to be found
  	if (!map || !isMapLoaded || !geoPermissionStatus || !location.state?.spotToFind) {
      return;
    }

    // 1. Clear any existing route from the map
  	const routeSource = map.getSource('route');
  	if (routeSource) {
      routeSource.setData({
        'type': 'Feature', 'properties': {},
        'geometry': { 'type': 'LineString', 'coordinates': [] }
      });
  	}

  	// 2. Get spot data
  	const { name, coords } = location.state.spotToFind;
  	const [spotLng, spotLat] = coords;
  	
  	setIsAutoPanEnabled(false); // Stop auto-pan
  	isNavigatingRef.current = true; // Set flag to prevent click

  	// 3. Get user location
  	const userMarker = userLocationMarkerRef.current;

  	// 4. Define function to show popup (used by both paths)
  	const showSpotPopup = () => {
      let address = `Coords: ${spotLat.toFixed(5)}, ${spotLng.toFixed(5)}`;
      const addrUrl = `https://api.maptiler.com/geocoding/${spotLng},${spotLat}.json?key=${MAPTILER_KEY}`;
      
      fetch(addrUrl)
        .then(response => response.json())
        .then(data => { address = data?.features?.[0]?.place_name || address; })
        .catch(err => { console.error("Reverse geocode failed for spot nav:", err); })
        .finally(() => {
          if (popupRef.current) popupRef.current.remove();
          if (clickMarkerRef.current) clickMarkerRef.current.remove();
  	       clickMarkerRef.current = new maplibregl.Marker({ color: "red" }).setLngLat(coords).addTo(map);
  	       popupRef.current = createPopup(spotLng, spotLat, name, address);
          popupRef.current.addTo(map);
        });
  	};
  	
  	// 5. Define the "Spot Only" fallback function
  	const showSpotOnly = (message) => {
  	  if (message) showErrorMessage(message);
  	  map.flyTo({ center: coords, zoom: 16, essential: true });
  	  showSpotPopup(); // Show the popup
  	  map.once('moveend', () => { isNavigatingRef.current = false; });
  	};

  	// 6. Define the "Draw Route" function
  	const fetchAndDrawRoute = (userLng, userLat) => {
      const url = `https://api.openrouteservice.org/v2/directions/cycling-regular/geojson`; //Drawing cycling-regular line
      const body = JSON.stringify({
        "coordinates": [ [userLng, userLat], [spotLng, spotLat] ]
      });

      fetch(url, {
        method: 'POST',
        headers: {
  	       'Accept': 'application/json, application/geo+json, application/gpx+xml, img/png; charset=utf-8',
  	       'Content-Type': 'application/json',
  	       'Authorization': OPENROUTE_KEY
  	     },
        body: body
      })
  	   .then(response => {
  	 	  if (!response.ok) throw new Error("Route not found");
  	 	  return response.json();
  	 	})
      .then(data => {
        if (data.features && data.features.length > 0) {
          const geometry = data.features[0].geometry; // The line data
  	       map.getSource('route').setData(geometry); // Draw line

  	       // Fit map to route
  	       const bounds = new maplibregl.LngLatBounds();
  	       geometry.coordinates.forEach(coord => bounds.extend(coord));
  	       map.fitBounds(bounds, {
  	     	  padding: { top: 150, bottom: 100, left: 100, right: 100 },
  	     	  essential: true
  	       });
        } else {
  	       throw new Error("No routes in response");
       }
      })
  	  .catch(err => {
  	 	  console.error("Routing error:", err);
  	 	  // Fallback to spot-only view if routing fails
  	 	  showSpotOnly("Could not fetch route. Showing spot only.");
  	 	})
  	  .finally(() => {
  	 	  // Whether route succeeded or failed, show the spot popup
  	 	  showSpotPopup(); 
  	 	  map.once('moveend', () => { isNavigatingRef.current = false; });
      });
  	};

  	// 7. MAIN LOGIC
  	if (geoPermissionStatus === 'denied' || geoPermissionStatus === 'unsupported') {
  	  // User has blocked location, just show the spot
  	  // showSpotOnly("Location disabled. Showing spot only."); //Comment for showing spot only
  	} else if (geoPermissionStatus === 'granted' || geoPermissionStatus === 'prompt') {
  	  // User has *either* already granted, or will be prompted now.
  	  // We use getCurrentPosition() because it's a one-time request that
  	  // will also trigger the permission prompt if needed.
  	  navigator.geolocation.getCurrentPosition(
  	 	  (position) => {
    	 	  // SUCCESS: We have the user's location
  	   	   const { longitude, latitude } = position.coords;
  	   	   fetchAndDrawRoute(longitude, latitude);
  	   	},
  	 	  (error) => {
  	 	 	  // ERROR: User clicked "Block" or GPS failed
  	 	 	  console.warn(`Geolocation error (${error.code}): ${error.message}`);
  	 	 	  showSpotOnly("Location denied or unavailable. Showing spot only.");
  	 	 	},
  	 	  { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 } // 10 sec timeout
   	 );
  	}
  }, [location.state?.id, navigate, isMapLoaded, geoPermissionStatus]); // <-- Add geoPermissionStatus

  //--- 1. Effect to START/STOP the Location Pinger ---
  useEffect(() => {
      if (isMapLoaded && geoPermissionStatus === 'granted' && anonClientId) { 
          startPinger();
      } else {
          if (pingerIntervalRef.current) {
              clearInterval(pingerIntervalRef.current);
              pingerIntervalRef.current = null;
          }
      }
      
      return () => {
          if (pingerIntervalRef.current) {
              clearInterval(pingerIntervalRef.current);
          }
      };
  }, [isMapLoaded, geoPermissionStatus, anonClientId]);


  // --- 2. Effect to START/STOP the Count Updater (CRASH FIX) ---
  useEffect(() => {
      if (isMapLoaded) {
          // Run the updater function every DISPLAY_UPDATE_MS
          updaterIntervalRef.current = setInterval(fetchAndDisplayCounts, DISPLAY_UPDATE_MS);
          
          // Run once immediately to load initial counts
          fetchAndDisplayCounts();
      }
      
      return () => {
          if (updaterIntervalRef.current) {
              clearInterval(updaterIntervalRef.current);
          }
      };
  }, [isMapLoaded]);


 // --- 3. Effect to RENDER NEARBY COUNTS (FINAL FIX) ---
useEffect(() => {
    // Wait for the map and markers to be ready
    if (!mapRef.current || spotMarkersRef.current.length === 0) return;
    
    // Loop through the markers we saved in our ref
    spotMarkersRef.current.forEach(marker => {
        // Get the marker's HTML element
        const markerEl = marker.getElement(); 
        if (!markerEl) return;

        // --- THIS IS THE FIX ---
        // 1. Get the spot ID directly from the dataset attribute we set during creation
        const spotId = Number(markerEl.dataset.spotId); 
        if (!spotId) return; // Skip if the ID wasn't set
        // --- END FIX ---

        // 2. Get the count from state (default to 0)
        // This line now works because 'spotId' is correct.
        const count = nearbyCounts[spotId] || 0;
        
        // 3. Find the count display element *inside* this specific marker
        const countEl = markerEl.querySelector('.spot-marker-count');
        
        if (countEl) {
            // Update the text
            countEl.innerText = `${count} users nearby`; 
              if (count == 1) {
                countEl.innerText = `${count} user nearby`;
              }
            
            // Update the visibility (we show it even if 0)
            countEl.style.display = 'flex'; 
        }
    });
}, [nearbyCounts]); // This hook runs every time 'nearbyCounts' is updated



  // --- ALL SEARCH FUNCTIONS (CORRECTED) ---

  const clearResultMarkers = () => {
    resultMarkersRef.current.forEach((marker) => marker.remove());
    resultMarkersRef.current = [];
  };

  const handleClearSearch = () => {
    setQuery("");     // Clear the text input
    setResults([]);   // Clear the results list
    clearResultMarkers(); // Clear the blue search markers from the map

    // Also clear any red "click" marker
    if (popupRef.current) {
      popupRef.current.remove();
      popupRef.current = null;
    }
    if (clickMarkerRef.current) {
      clickMarkerRef.current.remove();
      clickMarkerRef.current = null;
    }
  };

  const handleSearch = async (e) => {
    e?.preventDefault?.(); 
    const q = query.trim();

    // --- THIS IS THE FIX ---
    // If the query is empty, call handleClearSearch
    // instead of just returning (which was the old bug).
    if (!q) {
      handleClearSearch();
      return;
    }
    // --- END OF FIX ---

    if (clickMarkerRef.current) { clickMarkerRef.current.remove(); clickMarkerRef.current = null; } 
    if (popupRef.current) { popupRef.current.remove(); popupRef.current = null; }
    
    const bboxParam = UCONN_BBOX.join(","); 
    const proximityParam = UCONN_CENTER.join(","); 
    const typesParam = "poi,address"; 
    const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(q)}.json?key=${MAPTILER_KEY}&limit=8&bbox=${bboxParam}&proximity=${proximityParam}&types=${typesParam}`;
    
    try {
      const resp = await fetch(url); 
      if (!resp.ok) throw new Error(`Geocoding error ${resp.status}`);
      const data = await resp.json(); 
      const feats = (data.features || []).slice(0, 8);
      
      setResults(feats); 
      clearResultMarkers(); 
      const map = mapRef.current; 
      if (!map) return;
      
      feats.forEach((f, idx) => {
        const [lon, lat] = f.geometry.coordinates; 
        const placeName = f.text || "Result"; 
        const fullAddress = f.place_name || "";
        const popup = createPopup(lon, lat, placeName, fullAddress);
        const marker = new maplibregl.Marker({ color: "#007bff" }).setLngLat([lon, lat]).setPopup(popup).addTo(map); 
        resultMarkersRef.current.push(marker);
      });
      
      if (feats.length > 0) { 
        const [lon, lat] = feats[0].geometry.coordinates; 
        // Using zoom: 17 here to match your other zooms
        map.flyTo({ center: [lon, lat], zoom: 17, essential: true }); 
        if (resultMarkersRef.current[0]) { 
          resultMarkersRef.current[0].togglePopup(); 
          popupRef.current = resultMarkersRef.current[0].getPopup(); 
        } 
      }
    } catch (err) { 
      console.error("Search error:", err); 
      setResults([]); 
    }
  };

  const handleResultClick = (feature) => {
    const map = mapRef.current; 
    if (!map) return; 
    const [lon, lat] = feature.geometry.coordinates;

    setIsAutoPanEnabled(false);
    
    if (clickMarkerRef.current) { clickMarkerRef.current.remove(); clickMarkerRef.current = null; } 
    
    // Using zoom: 17 here to match your other zooms
    map.flyTo({ center: [lon, lat], zoom: 17, essential: true });
    
    const markerIndex = results.findIndex(r => r.id === feature.id); 
    const targetMarker = markerIndex !== -1 ? resultMarkersRef.current[markerIndex] : null;
    
    if (targetMarker) { 
      if (popupRef.current) popupRef.current.remove(); 
      targetMarker.togglePopup(); 
      popupRef.current = targetMarker.getPopup(); 
    } else { 
      if (popupRef.current) popupRef.current.remove(); 
      const placeName = feature.text || "Result"; 
      const fullAddress = feature.place_name || ""; 
      popupRef.current = createPopup(lon, lat, placeName, fullAddress); 
      popupRef.current.addTo(map); 
    }
  };
  // --- END SEARCH FUNCTIONS ---

  // --- Recenter Function (This is the "cancel spot" version) ---
  const handleRecenter = () => {
    const map = mapRef.current;
    const userMarker = userLocationMarkerRef.current;
    if (map && userMarker) {

      // --- ADD THIS BLOCK ---
      // Clear any existing route line
      const routeSource = map.getSource('route');
      if (routeSource) {
        routeSource.setData({
          'type': 'Feature', 'properties': {},
          'geometry': { 'type': 'LineString', 'coordinates': [] }
        });
      }

      // --- ADDED THIS BLOCK ---
      // This cancels the "spot view" or "click view"
      if (popupRef.current) {
        popupRef.current.remove();
        popupRef.current = null;
      }
      if (clickMarkerRef.current) {
        clickMarkerRef.current.remove();
        clickMarkerRef.current = null;
      }
      // --- END OF ADDED BLOCK ---
      // --- ADD THIS TO CLOSE CUSTOM POPUPS ---
      document.querySelectorAll('.custom-spot-popup').forEach(p => p.style.display = 'none');
      // --- END ADD ---

      const userCoords = userMarker.getLngLat();
      // Recenter Button Zoom
      map.flyTo({ center: [userCoords.lng, userCoords.lat], zoom: 16 });
      setShowRecenterButton(false);
      isUserInteractingRef.current = false;
      setIsAutoPanEnabled(true); // Re-enables auto-pan
    }
  };

  return (
    <div style={{ position: "relative", height: "100%", width: "100%" }}>
      {/* Sidebar (Corrected) */}
      <div className="sidebar">
        
        {/* Your new search form with the clear button */}
        <form onSubmit={handleSearch} className="search-form">
          <div className="input-wrapper">
            <input 
              className="search-input" 
              value={query} 
              onChange={(e) => setQuery(e.target.value)} 
              placeholder="Search campus (library, coffee...)" 
            />
            {query && (
              <button 
                type="button" 
                className="clear-search-button" 
                onClick={handleClearSearch}
              >
                &times; 
              </button>
            )}
          </div>
          <button className="search-button" type="submit">Search</button> 
        </form>
        
        {/* Your results container */}
        <div className="results-container"> 
          {results.length === 0 ? ( 
            <div className="no-results">No results yet. Search the campus or click the map.</div> 
          ) : ( 
            <ul className="results-list"> 
              {results.map((r, i) => ( 
                <li key={r.id || i} className="search-result-item" onClick={() => handleResultClick(r)}> 
                  <div className="result-title">{r.text}</div> 
                  <div className="result-sub">{r.place_name}</div> 
                </li> 
              ))} 
            </ul> 
          )} 
        </div>

        {/* --- THIS IS THE MISSING LINE --- */}
        <div className="results-note">Results limited to UConn Storrs area.</div>
        {/* --- END OF MISSING LINE --- */}

      </div>

      <div ref={mapContainerRef} className="map-container" />

      {errorMessage && (<div className="error-message">{errorMessage}</div>)}

      {/* Recenter Button JSX (Unchanged) */}
      {showRecenterButton && (
        <button className="recenter-button" onClick={handleRecenter}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
          <span>Recenter</span>
        </button>
      )}
    </div>
  );
}