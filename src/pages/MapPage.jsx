// src/MapPage.jsx
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "../index.css";
// import { studySpots } from './studySpotsData'; // Removed static import
import { useSpots } from '../features/spots/context/SpotsContext';
import { useLocationContext } from '../features/maps/context/LocationContext';
import { supabase } from '../supabaseClient';
import { useCheckIns } from '../features/maps/hooks/useCheckIns';
import { getBusynessColor } from '../features/maps/components/BusynessIndicator';
import SpotActionModal from '../features/spots/components/SpotActionModal';
import { useTheme } from '../ThemeContext';
import { getAppClientIdSync } from '../services/authService';

const MAPTILER_KEY = "kFU6mZVWkRPSa2mW4N5l";
const OPENROUTE_KEY = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImViYTg2OTk2ZjUzZDQxNTY5NGEzNDBlNDVlYmExMTM2IiwiaCI6Im11cm11cjY0In0=";
const UCONN_CENTER = [-72.2530, 41.8077];
const UCONN_BBOX = [-72.275, 41.795, -72.230, 41.820];
const STYLE_LIGHT = `https://api.maptiler.com/maps/openstreetmap/style.json?key=${MAPTILER_KEY}`;
const STYLE_DARK = `https://api.maptiler.com/maps/streets-v2-dark/style.json?key=${MAPTILER_KEY}`;
const STYLE_SATELLITE = `https://api.maptiler.com/maps/hybrid/style.json?key=${MAPTILER_KEY}`;

export default function MapPage() {
  const { theme } = useTheme();
  const [isSatellite, setIsSatellite] = useState(false);
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const userLocationRef = useRef(null);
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
  const clickIdRef = useRef(0); // Track clicks to prevent double-tap orphaned markers

  // --- ADD THESE NEW STATES/REFS/CONSTS ---
  const [nearbyCounts, setNearbyCounts] = useState({}); // { spotId: count, ... }
  const [checkInCounts, setCheckInCounts] = useState({}); // Stores live check-in totals
  const { spots: studySpots, loading: spotsLoading } = useSpots(); // Use context data
  const { location: globalLocation } = useLocationContext(); // <-- ADDED GLOBAL LOCATION FROM CONTEXT

  const pingerIntervalRef = useRef(null);
  const updaterIntervalRef = useRef(null); // <-- FIX: Declared here

  const COUNT_RADIUS_M = 75;
  const PING_FREQUENCY_MS = 10000;
  const DISPLAY_UPDATE_MS = 5000;

  const [activeCheckIn, setActiveCheckIn] = useState(null); // Stores current check-in data
  const autoCheckoutTimerRef = useRef(null);
  const notificationTimerRef = useRef(null);
  const [toastMessage, setToastMessage] = useState(null);

  const isUserInteractingRef = useRef(false);
  const [showRecenterButton, setShowRecenterButton] = useState(false);
  const [isAutoPanEnabled, setIsAutoPanEnabled] = useState(true);

  // Check-in modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [modalInitialMode, setModalInitialMode] = useState('check-in'); // 'menu' or 'check-in'
  const ignoreSheetOpenUntilRef = useRef(0);

  // This ref is correct and necessary
  const isAutoPanEnabledRef = useRef(isAutoPanEnabled);
  useEffect(() => {
    isAutoPanEnabledRef.current = isAutoPanEnabled;
  }, [isAutoPanEnabled]);

  const location = useLocation();
  const navigate = useNavigate();
  const [isRouteActive, setIsRouteActive] = useState(false); // State for Exit Directions button
  const isRouteActiveRef = useRef(isRouteActive);
  useEffect(() => {
    isRouteActiveRef.current = isRouteActive;
  }, [isRouteActive]);

  const activeRouteGeoJSONRef = useRef({ 'type': 'Feature', 'properties': {}, 'geometry': { 'type': 'LineString', 'coordinates': [] } });

  // --- NEW: Get real-time busyness data for all spots ---
  // REMOVED: useCheckIns(null) caused infinite refresh and 404 error. 
  // We use fetchCheckInCounts() instead.
  // const { checkIns: allSpotsBusyness } = useCheckIns(null, 10000); 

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


  // Function to send the user's location to Supabase
  const sendLocationPing = (lng, lat) => {
    const currentClientId = getAppClientIdSync();
    if (!currentClientId) return;

    // Convert standard JS coordinates to WKT format for PostGIS/GEOGRAPHY type
    const locationWKT = `POINT(${lng} ${lat})`;

    supabase.from('live_location_pings')
      .upsert({
        client_id: currentClientId,
        current_location: locationWKT,
        last_ping_at: new Date().toISOString()
      })
      .then(({ error }) => {
        if (error) console.error('Database Ping Error:', error);
      });
  };

  // Function to delete the user's live ping from the database
  const deleteLocationPing = () => {
    const currentClientId = getAppClientIdSync();
    if (!currentClientId) return;

    supabase.from('live_location_pings')
      .delete()
      .eq('client_id', currentClientId)
      .then(({ error }) => {
        if (error) console.error('Database Delete Ping Error:', error);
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

  // Function to display check ins
  const fetchCheckInCounts = async () => {
    const { data, error } = await supabase.rpc('get_all_active_checkins');

    if (error) console.error("Error fetching check-ins:", error);

    if (data) {
      // Convert array to object: { location_id: count }
      const counts = data.reduce((acc, item) => {
        acc[item.location_id] = item.active_count;
        return acc;
      }, {});
      setCheckInCounts(counts);
    }
  };

  // Function to start the location pinger (RESTORED OLD VERSION)
  const startPinger = () => {
    if (pingerIntervalRef.current) return;

    const pinger = () => {
      // 1. Get the last known location from our "Ear" (the Blue Dot watcher)
      // This is INSTANT because it reads from memory, it doesn't ask the GPS.
      const lastKnownLocation = userLocationRef.current;

      // 2. If the "Ear" hasn't found a location yet, just wait.
      if (!lastKnownLocation) {
        console.log("Pinger: Waiting for first location fix...");
        return;
      }

      // 3. Send the ping instantly
      sendLocationPing(lastKnownLocation.longitude, lastKnownLocation.latitude);
    };

    pingerIntervalRef.current = setInterval(pinger, PING_FREQUENCY_MS);
    pinger(); // Run once immediately
  };
  // --- END OF ADDED FUNCTIONS ---


  // --- CHECK FOR EXISTING ACTIVE CHECK-IN ON LOAD ---
  useEffect(() => {
    const checkActiveCheckIn = async () => {
      const currentClientId = getAppClientIdSync();
      if (!currentClientId) return;

      const { data } = await supabase
        .from('check_ins')
        .select('*')
        .eq('client_id', currentClientId)
        .is('checked_out_at', null)
        .maybeSingle();
      if (data) setActiveCheckIn(data);
    };

    // Run immediately
    checkActiveCheckIn();

    // Also re-run occasionally in case of log in/out
    const interval = setInterval(checkActiveCheckIn, 10000);
    return () => clearInterval(interval);
  }, []);

  // --- NEW: Switch Map Style when Theme Changes ---
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // 1. Switch the style
    const targetStyle = isSatellite
      ? STYLE_SATELLITE
      : (theme === 'dark' ? STYLE_DARK : STYLE_LIGHT);
    map.setStyle(targetStyle);

    // Note: The 'styledata' listener in the main useEffect handles restoring layers
  }, [theme, isSatellite]); // Run whenever 'theme' changes


  // Main map initialization and event listeners
  useEffect(() => {
    if (mapRef.current) return;
    const initialStyle = theme === 'dark' ? STYLE_DARK : STYLE_LIGHT;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: initialStyle,
      center: UCONN_CENTER,
      zoom: 16,
      minZoom: 0,
      maxZoom: 20,
      pitchWithRotate: false, // Prevent rotating from changing pitch
      touchPitch: false,      // Prevent two-finger drag pitch
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false, showZoom: true }), "top-right");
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

    // Helper to ensure route layers exist
    const ensureRouteLayers = () => {
      if (!map.getSource('route')) {
        map.addSource('route', {
          'type': 'geojson',
          'data': activeRouteGeoJSONRef.current
        });
      } else {
        map.getSource('route').setData(activeRouteGeoJSONRef.current);
      }

      if (!map.getLayer('route-glow')) {
        map.addLayer({
          'id': 'route-glow', 'type': 'line', 'source': 'route',
          'layout': { 'line-join': 'round', 'line-cap': 'round' },
          'paint': {
            'line-color': '#0ea5e9', // Professional subtle blue (sky-500)
            'line-width': 8,
            'line-opacity': 0.2,
            'line-blur': 2
          }
        });
      }

      if (!map.getLayer('route')) {
        map.addLayer({
          'id': 'route', 'type': 'line', 'source': 'route',
          'layout': { 'line-join': 'round', 'line-cap': 'round' },
          'paint': {
            'line-color': '#0284c7', // Professional deeper blue (sky-600)
            'line-width': 4,
            'line-opacity': 1,
            'line-dasharray': [0, 2] // Creates the dotted effect (0 length dash, 2 width spacing)
          }
        });
      }
    };

    map.on('styledata', ensureRouteLayers);

    map.on("load", async () => {
      try { map.resize(); } catch (e) { }
      setGeoPermissionStatus('prompt');

      // Ensure layers are present on initial load
      ensureRouteLayers();


      // --- CUSTOM SPOT MARKERS MOVED TO SEPARATE EFFECT ---
      setIsMapLoaded(true);
      setIsMapLoaded(true);
    });


    // Map click handler (This is the fixed version)
    // Map click handler (This is the fixed version)
    map.on("click", async (e) => {
      // --- THIS IS THE FIX ---
      // If we are navigating from a spot, ignore this click
      document.querySelectorAll('.custom-spot-popup').forEach(p => p.style.display = 'none');
      if (isNavigatingRef.current || isRouteActiveRef.current) {
        return;
      }
      // If the click was on any marker, do nothing.
      if (e.originalEvent.target.closest('.maplibregl-marker')) {
        return;
      }
      // --- END FIX ---

      const { lng, lat } = e.lngLat; if (!map) return;

      const currentClickId = ++clickIdRef.current;

      // --- ADD THIS BLOCK ---
      // Clear any existing route line
      const emptyRoute = {
        'type': 'Feature', 'properties': {},
        'geometry': { 'type': 'LineString', 'coordinates': [] }
      };
      activeRouteGeoJSONRef.current = emptyRoute;
      const routeSource = map.getSource('route');
      if (routeSource) {
        routeSource.setData(emptyRoute);
      }
      // --- END OF ADDED BLOCK ---

      // Clear any previous 'click' marker or popup
      if (popupRef.current) { popupRef.current.remove(); popupRef.current = null; }
      if (clickMarkerRef.current) { clickMarkerRef.current.remove(); clickMarkerRef.current = null; }

      // --- Geocoding logic (unchanged) ---
      let nameFromMap = ""; try { const queryPx = 5; const bbox = [[e.point.x - queryPx, e.point.y - queryPx], [e.point.x + queryPx, e.point.y + queryPx]]; const features = map.queryRenderedFeatures(bbox); let namedFeature = features.find(f => f.layer.type === 'symbol' && f.properties.name); if (!namedFeature) namedFeature = features.find(f => f.layer.type === 'fill' && f.properties.name); if (namedFeature) nameFromMap = namedFeature.properties.name; } catch (queryErr) { console.warn("queryRenderedFeatures error:", queryErr); }
      const fallbackCoords = `Coords: ${lat.toFixed(5)}, ${lng.toFixed(5)}`; let address = fallbackCoords; let nameFromAPI = ""; const addrUrl = `https://api.maptiler.com/geocoding/${lng},${lat}.json?key=${MAPTILER_KEY}`; const poiUrl = `https://api.maptiler.com/geocoding/${lng},${lat}.json?key=${MAPTILER_KEY}&types=poi&limit=1`; try { const [addrResponse, poiResponse] = await Promise.all([fetch(addrUrl), fetch(poiUrl)]); if (addrResponse.ok) { const addrData = await addrResponse.json(); address = addrData?.features?.[0]?.place_name || fallbackCoords; } if (poiResponse.ok) { const poiData = await poiResponse.json(); nameFromAPI = poiData?.features?.[0]?.text || ""; } } catch (err) { console.error("Reverse geocode error:", err); }
      const buildingName = nameFromAPI || nameFromMap; const title = buildingName ? escapeHtml(buildingName) : escapeHtml(address); const subtitle = buildingName ? escapeHtml(address) : "";
      // --- End Geocoding logic ---

      // Abort if the user clicked again while we were resolving the geocoding promise
      if (currentClickId !== clickIdRef.current) return;

      // Use the createPopup helper (it has the close listener built in)
      popupRef.current = createPopup(lng, lat, title, subtitle);
      popupRef.current.addTo(map);

      // --- 6. CREATE THE CUSTOM PAW MARKER ---
      const el = document.createElement('div');
      el.className = 'custom-click-marker'; // Use the class we defined in index.css

      // Create the marker using the element and add to map
      const pawMarker = new maplibregl.Marker({ element: el })
        .setLngLat([lng, lat])
        .addTo(map);

      // Add the popup to the map
      clickMarkerRef.current = pawMarker;
    }); // End map.on("click")


    // Cleanup function
    return () => {
      if (watchIdRef.current) { navigator.geolocation.clearWatch(watchIdRef.current); }
      // Clean up markers
      spotMarkersRef.current.forEach(marker => marker.remove());
      spotMarkersRef.current = [];

      if (mapRef.current) {
        mapRef.current.off('dragstart', onInteractionStart);
        mapRef.current.off('touchstart', onInteractionStart);
        mapRef.current.off('dragend', onInteractionEnd);
        mapRef.current.off('touchend', onInteractionEnd);
        mapRef.current.off('moveend', updateRecenterButtonVisibility);
        mapRef.current.remove();
        mapRef.current = null;
      }
    };

  }, []); // CHANGED: Empty dependency array so map only initializes ONCE.

  const nearbyCountsRef = useRef(nearbyCounts);

  // Update ref when state changes
  useEffect(() => {
    nearbyCountsRef.current = nearbyCounts;
  }, [nearbyCounts]);

  const studySpotsRef = useRef(studySpots);
  useEffect(() => {
    studySpotsRef.current = studySpots;
  }, [studySpots]);

  // --- STABLE DEPENDENCY FOR MARKERS ---
  // This ensures we only recreate DOM elements if the spots THEMSELVES change (id, coords, img),
  // not just when the busyness/context updates.
  const spotsStable = useMemo(() => {
    return JSON.stringify(studySpots.map(s => ({
      id: s.id,
      coords: s.coords,
      imageUrl: s.imageUrl,
      name: s.name
    })));
  }, [studySpots]);

  // --- EFFECT 1: INITIALIZE MARKERS (Run once when spots STRUCTURE changes) ---
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapLoaded) return;

    // Clear existing markers to be safe
    spotMarkersRef.current.forEach(marker => marker.remove());
    spotMarkersRef.current = [];

    // Parse back the stable spots or just use studySpots (stable deps ensures we are in sync)
    studySpots.forEach(spot => {
      const [lng, lat] = spot.coords;

      // Parent
      const el = document.createElement('div');
      el.className = 'spot-marker';
      el.dataset.spotId = spot.id;

      // Image
      const innerEl = document.createElement('div');
      innerEl.className = 'spot-marker-image';
      innerEl.style.backgroundImage = `url(${spot.imageUrl})`;
      innerEl.style.border = "3px solid #fff";
      innerEl.style.boxShadow = "0 2px 4px rgba(0,0,0,0.3)";
      el.appendChild(innerEl);

      // Count Bubble Container
      const countDisplay = document.createElement('div');
      countDisplay.className = 'spot-marker-count';
      countDisplay.dataset.spotId = spot.id;
      countDisplay.style.display = 'flex';

      // --- INITIALIZE CONTENT WITH CURRENT STATE ---
      const currentCount = nearbyCounts[spot.id] || 0;
      const isCheckedIn = activeCheckIn && String(activeCheckIn.location_id) === String(spot.id);
      const userText = currentCount === 1 ? 'user' : 'users';

      let htmlContent = currentCount > 0 ? `
            <div class="spot-bubble-nearby">
                ${currentCount} ${userText} nearby
            </div>
        ` : '';
      if (isCheckedIn) {
        htmlContent = `
                <div class="spot-bubble-checkin-count" style="background-color: #22c55e; color: white; border: none; margin-bottom: 2px;">
                    You are checked in here
                </div>
                ${htmlContent}
             `;
        // Initial style for check-in
        innerEl.style.borderColor = '#22c55e';
        innerEl.style.boxShadow = '0 0 10px #22c55e';
      }

      countDisplay.innerHTML = htmlContent;
      el.appendChild(countDisplay);

      // Popup
      const customPopupEl = document.createElement('div');
      customPopupEl.className = 'custom-spot-popup';
      customPopupEl.style.display = 'none';
      el.appendChild(customPopupEl);

      // Add to map
      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([lng, lat])
        .addTo(map);

      // Click Listener
      el.addEventListener('click', async (e) => {
        e.stopPropagation();

        if (Date.now() < ignoreSheetOpenUntilRef.current) {
          return;
        }

        if (isRouteActiveRef.current) {
          return;
        }

        innerEl.classList.add('pulse-animation');
        innerEl.addEventListener('animationend', () => { innerEl.classList.remove('pulse-animation'); }, { once: true });

        document.querySelectorAll('.custom-spot-popup').forEach(p => p.style.display = 'none');
        if (popupRef.current) popupRef.current.remove();
        if (clickMarkerRef.current) clickMarkerRef.current.remove();

        // Clear route
        const emptyRoute = { 'type': 'Feature', 'properties': {}, 'geometry': { 'type': 'LineString', 'coordinates': [] } };
        activeRouteGeoJSONRef.current = emptyRoute;
        const routeSource = map.getSource('route');
        if (routeSource) { routeSource.setData(emptyRoute); }

        // --- USE REF TO GET LATEST DATA ---
        // Even though this listener is old, the Ref.current is always fresh!
        const freshNearbyCounts = nearbyCountsRef.current || {};
        const userCount = freshNearbyCounts[spot.id] || 0;

        // Find this spot in the globally managed spots list to get the official busyness percentage
        const spotData = studySpotsRef.current.find(s => s.id === spot.id);
        const busynessLevel = spotData ? spotData.busynessPercentage : 0;

        setSelectedLocation({
          id: spot.id,
          name: spot.name,
          coords: [lng, lat],
          busynessLevel: busynessLevel,
          userCount: userCount
        });
        setModalInitialMode('menu');
        setIsModalOpen(true);
        map.flyTo({ center: [lng, lat], zoom: 16, essential: true });
      });

      // Store
      spotMarkersRef.current.push(marker);
    });
  }, [spotsStable, isMapLoaded]); // DEPENDENCY CHANGED: Now stable!

  // --- EFFECT 2: UPDATE MARKER CONTENT (Runs when data changes) ---
  useEffect(() => {
    // Iterate over existing markers and update their DOM
    spotMarkersRef.current.forEach(marker => {
      const el = marker.getElement();
      const spotId = el.dataset.spotId;
      if (!spotId) return;

      // 1. Get Data
      const currentCount = nearbyCounts[spotId] || 0;
      const isCheckedIn = activeCheckIn && String(activeCheckIn.location_id) === String(spotId);

      // 2. Find the count display container
      const countDisplay = el.querySelector('.spot-marker-count');

      // 3. Build HTML
      const userText = currentCount === 1 ? 'user' : 'users';

      let htmlContent = currentCount > 0 ? `
            <div class="spot-bubble-nearby">
                ${currentCount} ${userText} nearby
            </div>
        ` : '';

      // If Checked In, add the green badge
      if (isCheckedIn) {
        htmlContent = `
                <div class="spot-bubble-checkin-count" style="background-color: #22c55e; color: white; border: none; margin-bottom: 2px;">
                    You are checked in here
                </div>
                ${htmlContent}
             `;
      }

      // 4. Update DOM
      if (countDisplay) {
        countDisplay.innerHTML = htmlContent;
      }

      // 5. Update Image Border if checked in
      const imgEl = el.querySelector('.spot-marker-image');
      if (imgEl) {
        if (isCheckedIn) {
          imgEl.style.borderColor = '#22c55e';
          imgEl.style.boxShadow = '0 0 10px #22c55e';
        } else {
          imgEl.style.borderColor = '#fff';
          imgEl.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';
        }
      }
    });

  }, [nearbyCounts, activeCheckIn]); // Runs whenever data changes, very fast, no flicker

  // --- SYNC GLOBAL LOCATION TO MAP MARKER (Replaces local watcher) ---
  useEffect(() => {
    // Wait for Map and Location
    if (!isMapLoaded || !globalLocation) return;

    // Update status
    setGeoPermissionStatus('granted');

    const { latitude, longitude } = globalLocation;
    const map = mapRef.current;
    if (!map) return;

    // Update Ref
    userLocationRef.current = { latitude, longitude };

    // Create or Update Marker - ALWAYS
    if (!userLocationMarkerRef.current) {
      // Create new marker
      const el = document.createElement('div');
      el.className = 'user-marker-container';
      el.style.width = '40px';
      el.style.height = '40px';
      el.style.zIndex = '9999'; // Ensure it's on top of everything

      const innerEl = document.createElement('div');
      innerEl.className = 'custom-user-marker';
      innerEl.style.width = '100%';
      innerEl.style.height = '100%';
      innerEl.style.backgroundImage = "url('https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/location_marker.png')";
      innerEl.style.backgroundSize = 'contain';
      innerEl.style.backgroundRepeat = 'no-repeat';
      innerEl.style.backgroundPosition = 'center';

      el.appendChild(innerEl);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([longitude, latitude])
        .addTo(map);

      // --- HIT TEST LOGIC FOR USER CLICK-THROUGH ---
      el.addEventListener('click', (e) => {
        e.stopPropagation();

        if (isRouteActiveRef.current) return;

        // 1. Temporarily hide the user marker
        el.style.visibility = 'hidden';

        // 2. See what physical DOM element is directly beneath the mouse pointer!
        const hitElement = document.elementFromPoint(e.clientX, e.clientY);

        // 3. Reveal the marker instantly so the user doesn't see a flicker
        el.style.visibility = 'visible';

        // 4. Analysis: Did we hit a Spot Marker?
        // MapLibre markers often have children. Climb up to see if we hit a spot marker container.
        const spotMarkerEl = hitElement ? hitElement.closest('.spot-marker') : null;

        if (spotMarkerEl) {
          // If a Spot Marker was underneath us, programmatically click it!
          spotMarkerEl.click();
        } else {
          // Nothing except the floor was beneath us. Show our "Your Location" styling!
          if (popupRef.current) popupRef.current.remove();

          popupRef.current = createPopup(longitude, latitude, "Your location", "Loading...");
          popupRef.current.addTo(map);

          // Fetch the specific location name
          const poiUrl = "https://api.maptiler.com/geocoding/" + longitude + "," + latitude + ".json?key=" + MAPTILER_KEY + "&types=poi,building&limit=1";
          fetch(poiUrl)
            .then(res => res.json())
            .then(data => {
              const name = data?.features?.[0]?.text;
              if (popupRef.current) {
                const contentEl = popupRef.current.getElement();
                if (contentEl) {
                  const popupHtmlDiv = contentEl.querySelector('.popup-html');
                  if (popupHtmlDiv) {
                    const titleHtml = "<strong>Your location</strong>";
                    const subtitleHtml = name ? '<div style="font-size:12px;color:#333;margin-top:2px;">' + escapeHtml(name) + '</div>' : "";
                    popupHtmlDiv.innerHTML = titleHtml + subtitleHtml;
                  }
                }
              }
            })
            .catch(() => {
              if (popupRef.current) {
                const contentEl = popupRef.current.getElement();
                if (contentEl) {
                  const popupHtmlDiv = contentEl.querySelector('.popup-html');
                  if (popupHtmlDiv) popupHtmlDiv.innerHTML = "<strong>Your location</strong>";
                }
              }
            });
        }
      });
      userLocationMarkerRef.current = marker;
    } else {
      // Update existing
      userLocationMarkerRef.current.setLngLat([longitude, latitude]);

      // Safety check: ensure it's on the map
      const el = userLocationMarkerRef.current.getElement();
      if (el && !el.isConnected) {
        userLocationMarkerRef.current.addTo(map);
      }
    }

    // Auto-pan logic
    if (isAutoPanEnabledRef.current && !isUserInteractingRef.current) {
      map.panTo([longitude, latitude]);
    }

  }, [globalLocation, isMapLoaded]);

  // --- NEW EFFECT TO HANDLE SPOT NAVIGATION (WITH OPENROUTESERVICE) ---
  useEffect(() => {
    const map = mapRef.current;

    // Wait for map, loaded status, permission status, and a spot to be found
    if (!map || !isMapLoaded || !geoPermissionStatus || !location.state?.spotToFind) {
      return;
    }

    // 1. Clear any existing route from the map
    const emptyRoute = {
      'type': 'Feature', 'properties': {},
      'geometry': { 'type': 'LineString', 'coordinates': [] }
    };
    activeRouteGeoJSONRef.current = emptyRoute;
    const routeSource = map.getSource('route');
    if (routeSource) {
      routeSource.setData(emptyRoute);
    }

    // 2. Get spot data
    const { name, coords } = location.state.spotToFind;
    const [spotLng, spotLat] = coords;

    // --- FIX: Consume the route intent so it doesn't trigger on refresh or navigation ---
    navigate(location.pathname, { replace: true, state: {} });

    setIsAutoPanEnabled(false); // Stop auto-pan
    isNavigatingRef.current = true; // Set flag to prevent click

    // 3. Get user location
    const userMarker = userLocationMarkerRef.current;

    // 4. Define function to show popup (used by both paths)
    const showSpotPopup = () => {
      let address = `Coords: ${spotLat.toFixed(5)}, ${spotLng.toFixed(5)} `;
      const addrUrl = `https://api.maptiler.com/geocoding/${spotLng},${spotLat}.json?key=${MAPTILER_KEY}`;

      fetch(addrUrl)
        .then(response => response.json())
        .then(data => { address = data?.features?.[0]?.place_name || address; })
        .catch(err => { console.error("Reverse geocode failed for spot nav:", err); })
        .finally(() => {
          if (popupRef.current) popupRef.current.remove();
          if (clickMarkerRef.current) clickMarkerRef.current.remove();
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
      const url = `https://api.openrouteservice.org/v2/directions/cycling-regular/geojson`;
      const body = JSON.stringify({
        "coordinates": [[userLng, userLat], [spotLng, spotLat]],
        "preference": "fastest"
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
            const fullCoordinates = geometry.coordinates;

            // --- ANIMATION LOGIC ---
            let animationFrameId;
            let currentIdx = 0;
            const speed = 2; // Points per frame (higher = faster)

            const animateLine = () => {
              if (currentIdx < fullCoordinates.length) {
                // Add next chunk of points
                const currentCoords = fullCoordinates.slice(0, currentIdx + speed);

                // Update map data
                const currentData = {
                  'type': 'Feature',
                  'properties': {},
                  'geometry': {
                    'type': 'LineString',
                    'coordinates': currentCoords
                  }
                };
                activeRouteGeoJSONRef.current = currentData;
                const routeSource = map.getSource('route');
                if (routeSource) {
                  routeSource.setData(currentData);
                }

                currentIdx += speed;
                animationFrameId = requestAnimationFrame(animateLine);
              } else {
                // Ensure full line is drawn at end
                const finalData = { 'type': 'Feature', 'properties': {}, 'geometry': geometry };
                activeRouteGeoJSONRef.current = finalData;
                const routeSource = map.getSource('route');
                if (routeSource) routeSource.setData(finalData);
              }
            };

            // Start Animation
            animateLine();

            setIsRouteActive(true); // Show Exit Button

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

    // 7. MAIN LOGIC (Updated to use Global Context)
    if (globalLocation) {
      // We have location from context! Use it immediately.
      const { longitude, latitude } = globalLocation;
      fetchAndDrawRoute(longitude, latitude);
    } else {
      // No global location yet? 
      // We could try to fetch it, but usually globalLocation should be available if permission is granted.
      // If it's loading, maybe we wait? But for now, let's keep the fallback simple.

      if (geoPermissionStatus === 'denied' || geoPermissionStatus === 'unsupported') {
        showSpotOnly("Location disabled. Showing spot only.");
      } else {
        // Fallback to trying to get it manually if context is null (rare cases)
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { longitude, latitude } = position.coords;
            fetchAndDrawRoute(longitude, latitude);
          },
          (error) => {
            console.warn(`Geolocation error (${error.code}): ${error.message}`);
            showSpotOnly("Location denied or unavailable. Showing spot only.");
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      }
    }
  }, [location.state?.id, navigate, isMapLoaded, geoPermissionStatus]); // <-- Add geoPermissionStatus

  // --- 1. Effect to START/STOP the Location Pinger ---
  useEffect(() => {
    // Logic: Once map is loaded AND we have confirmed permission (from Fix 2), start the interval.
    // The current client ID is evaluated inside the pinger itself now, so we don't need it as a dependency!
    if (isMapLoaded && geoPermissionStatus === 'granted') {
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
  }, [isMapLoaded, geoPermissionStatus]);


  // --- 2. Effect to START/STOP the Count Updater ---
  useEffect(() => {
    if (isMapLoaded) {
      // Define a wrapper to call both
      const updateAll = () => {
        fetchAndDisplayCounts(); // Nearby (Blue dots)
        fetchCheckInCounts();    // Check-ins (Database)
      };

      updaterIntervalRef.current = setInterval(updateAll, DISPLAY_UPDATE_MS);

      // Run immediately
      updateAll();
    }

    return () => {
      if (updaterIntervalRef.current) {
        clearInterval(updaterIntervalRef.current);
      }
    };
  }, [isMapLoaded]);


  //  // --- 3. Effect to RENDER NEARBY COUNTS AND BUSYNESS (ENHANCED) ---
  // useEffect(() => {
  //     // Wait for the map and markers to be ready
  //     if (!mapRef.current || spotMarkersRef.current.length === 0) return;

  //     // Loop through the markers we saved in our ref
  //     spotMarkersRef.current.forEach(marker => {
  //         // Get the marker's HTML element
  //         const markerEl = marker.getElement();
  //         if (!markerEl) return;

  //         // 1. Get the spot ID directly from the dataset attribute we set during creation
  //         const spotId = Number(markerEl.dataset.spotId);
  //         if (!spotId) return; // Skip if the ID wasn't set

  //         // 2. Get the count from state (default to 0)
  //         const count = nearbyCounts[spotId] || 0;

  //         // 3. Get busyness data for this spot (from check-ins)
  //         const busynessData = allSpotsBusyness?.[spotId];
  //         const busynessLevel = busynessData?.avgBusyness || null;
  //         const checkInCount = busynessData?.activeCount || 0;

  //         // 4. Get color based on busyness level
  //         const colorInfo = getBusynessColor(busynessLevel);

  //         // 5. Find the count display element *inside* this specific marker
  //         const countEl = markerEl.querySelector('.spot-marker-count');

  //         if (countEl) {
  //             // SCENARIO A: There are explicit check-ins (Friend's Logic)
  //             if (checkInCount > 0) {
  //                 countEl.innerHTML = `
  //                     <div style="
  //                         background-color: ${colorInfo.color};
  //                         color: white;
  //                         padding: 4px 8px;
  //                         border-radius: 12px;
  //                         font-size: 11px;
  //                         font-weight: bold;
  //                         box-shadow: 0 2px 4px rgba(0,0,0,0.3);
  //                         display: flex;
  //                         align-items: center;
  //                         gap: 4px;
  //                         width: 100%;
  //                         height: 100%;
  //                         justify-content: center;
  //                     ">
  //                         <span style="font-size: 13px;">${busynessLevel ? busynessLevel.toFixed(1) : '-'}</span>
  //                         <span style="opacity: 0.9;">• ${checkInCount} check-in${checkInCount !== 1 ? 's' : ''}</span>
  //                     </div>
  //                 `;
  //                 // Ensure the parent container doesn't conflict with the inner HTML styles
  //                 countEl.style.padding = '0';
  //                 countEl.style.border = 'none';
  //                 countEl.style.background = 'none';
  //             } 
  //             // SCENARIO B: No check-ins, just nearby users (Your Logic + Dark Mode Support)
  //             else {
  //                 // 1. Set the text
  //                 countEl.innerText = `${count} user${count !== 1 ? 's' : ''} nearby`;

  //                 // 2. CRITICAL: Clear all inline styles. 
  //                 // This allows 'src/index.css' to take over.
  //                 // In Light Mode -> CSS makes it White.
  //                 // In Dark Mode -> CSS makes it Dark/Transparent.
  //                 countEl.style.backgroundColor = '';
  //                 countEl.style.color = '';
  //                 countEl.style.padding = '';
  //                 countEl.style.border = '';
  //                 countEl.style.background = ''; // Clear shorthand
  //                 countEl.style.width = '';
  //                 countEl.style.height = '';
  //             }

  //             // Always show the bubble
  //             countEl.style.display = 'flex';
  //         }
  //     });
  // }, [nearbyCounts, allSpotsBusyness]); // This hook runs every time data is updated

  // --- 3. Effect to RENDER NEARBY COUNTS AND ACTIVE STATUS (Combined Stack) ---
  useEffect(() => {
    if (!mapRef.current || spotMarkersRef.current.length === 0) return;

    spotMarkersRef.current.forEach(marker => {
      const markerEl = marker.getElement();
      if (!markerEl) return;
      const spotId = Number(markerEl.dataset.spotId);
      if (!spotId) return;

      // 1. VISUAL: Active Check-In Border (Pulse/Glow for current user)
      const innerEl = markerEl.querySelector('.spot-marker-image');
      const isActiveSpot = activeCheckIn?.location_id === spotId;

      if (innerEl) {
        if (isActiveSpot) {
          innerEl.style.border = "3px solid #22c55e";
          innerEl.style.boxShadow = "0 0 15px rgba(34, 197, 94, 0.6)";
        } else {
          innerEl.style.border = "3px solid #fff";
          innerEl.style.boxShadow = "0 2px 4px rgba(0,0,0,0.3)";
        }
      }

      // 2. DATA
      const nearbyCount = nearbyCounts[spotId] || 0;
      const liveCheckInCount = checkInCounts[spotId] || 0; // From your new Supabase function

      // 3. RENDER STACK
      const countEl = markerEl.querySelector('.spot-marker-count');

      if (countEl) {
        let htmlContent = '';
        let bubbleContent = '';
        let bubbleStyle = '';

        // --- LOGIC: Combine Check-ins and Nearby into ONE bubble ---
        if (liveCheckInCount > 0) {
          // Case A: People are checked in -> Show Green Border & Combined Text
          bubbleStyle = 'border: 2px solid #22c55e; font-weight: 600;';

          bubbleContent = nearbyCount > 0
            ? `
                    <span style="color: #15803d; font-weight: 800;">${liveCheckInCount} checked in</span>
                    <span style="margin: 0 5px; color: #ccc;">|</span>
                    <span>${nearbyCount} nearby</span>
                `
            : `<span style="color: #15803d; font-weight: 800;">${liveCheckInCount} checked in</span>`;
        } else {
          // Case B: Show nearby only when count is positive
          if (nearbyCount > 0) {
            bubbleContent = `${nearbyCount} user${nearbyCount !== 1 ? 's' : ''} nearby`;
          }
        }

        // Render only when there is something to show
        if (bubbleContent) {
          htmlContent += `
                <div class="spot-bubble-nearby" style="${bubbleStyle}">
                    ${bubbleContent}
                </div>
            `;
        }

        // --- BOTTOM: "You are here" (Only if YOU are checked in) ---
        if (isActiveSpot) {
          htmlContent += `
                    <div class="spot-bubble-active">
                        ✓ Checked in here
                    </div>
                `;
        }

        countEl.innerHTML = htmlContent;
      }
    });
  }, [nearbyCounts, checkInCounts, activeCheckIn, isMapLoaded]);


  // --- ALL SEARCH FUNCTIONS (CORRECTED) ---

  const clearResultMarkers = () => {
    resultMarkersRef.current.forEach((marker) => marker.remove());
    resultMarkersRef.current = [];
  };

  // --- Real-time Autocomplete Effect ---
  useEffect(() => {
    const q = query.trim();
    if (q.length === 0) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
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
      } catch (err) {
        console.error("Autocomplete error:", err);
      }
    }, 400); // 400ms debounce

    return () => clearTimeout(timer);
  }, [query]);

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

        // CREATE CUSTOM MARKER ELEMENT (Paw Icon)
        const el = document.createElement('div');
        el.className = 'search-result-marker';
        el.style.width = '35px'; // Slightly larger for visibility
        el.style.height = '35px';
        el.style.backgroundImage = "url('https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PawIcon.png')";
        el.style.backgroundSize = 'contain';
        el.style.backgroundRepeat = 'no-repeat';
        el.style.backgroundPosition = 'center';
        el.style.cursor = 'pointer';

        const marker = new maplibregl.Marker({ element: el }).setLngLat([lon, lat]).setPopup(popup).addTo(map);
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

    // 1. Clear any existing "click" or previous search selection marker
    if (clickMarkerRef.current) { clickMarkerRef.current.remove(); clickMarkerRef.current = null; }

    // 2. Identify if this result corresponds to an existing Study Spot
    // Comparison by name (text) AND coordinates proximity
    const matchedSpot = studySpots.find(s => {
      const nameMatch = s.name && feature.text && s.name.toLowerCase() === feature.text.toLowerCase();
      const dist = Math.sqrt(Math.pow(s.coords[0] - lon, 2) + Math.pow(s.coords[1] - lat, 2));
      return nameMatch || dist < 0.0001; // Approx 10m tolerance
    });

    // 3. ZOOM/FLY first
    map.flyTo({ center: [lon, lat], zoom: 17, essential: true });

    // 4. Handle Popup logic (shared with markers)
    const placeName = feature.text || "Result";
    const fullAddress = feature.place_name || "";
    const popup = createPopup(lon, lat, placeName, fullAddress);

    // 5. If NOT a study spot, add the PAW ICON
    if (!matchedSpot) {
      const el = document.createElement('div');
      el.className = 'custom-click-marker'; // Paw icon style
      const pMarker = new maplibregl.Marker({ element: el })
        .setLngLat([lon, lat])
        .setPopup(popup)
        .addTo(map);
      
      clickMarkerRef.current = pMarker;
      pMarker.togglePopup();
      popupRef.current = pMarker.getPopup();
    } else {
      // It is a study spot. The blue dot is already there. Just show the popup!
      if (popupRef.current) popupRef.current.remove();
      popup.addTo(map);
      popupRef.current = popup;
    }
  };
  // --- END SEARCH FUNCTIONS ---

  // --- Recenter Function (Fixed to reset rotation) ---
  const handleRecenter = () => {
    const map = mapRef.current;
    const userMarker = userLocationMarkerRef.current;
    if (map && userMarker) {

      // --- ADD THIS BLOCK ---
      // Only clear routes and popups if we are NOT actively navigating.
      if (!isRouteActive) {
        // Clear any existing route line
        const routeSource = map.getSource('route');
        if (routeSource) {
          routeSource.setData({
            'type': 'Feature', 'properties': {},
            'geometry': { 'type': 'LineString', 'coordinates': [] }
          });
        }
        setIsRouteActive(false); // Hide Exit Button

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
      }

      const userCoords = userMarker.getLngLat();

      // --- UPDATED FLYTO LINE ---
      map.flyTo({
        center: [userCoords.lng, userCoords.lat],
        zoom: 16,
        bearing: 0, // Resets rotation (North is up)
        pitch: 0    // Resets tilt (Top-down view)
      });
      // --------------------------

      setShowRecenterButton(false);
      isUserInteractingRef.current = false;
      setIsAutoPanEnabled(true); // Re-enables auto-pan
    }
  };

  // --- Check-in Modal Functions ---
  const handleCheckIn = async (locationId, durationMs = null) => {
    const currentClientId = getAppClientIdSync();
    if (!currentClientId) return;

    // 1. CHECK: Does this user already have a row in the table?
    const { data: existingRows, error: fetchError } = await supabase
      .from('check_ins')
      .select('id')
      .eq('client_id', currentClientId)
      .limit(1);

    if (fetchError) {
      console.error("Error checking existence:", fetchError);
      showErrorMessage("Network error. Please try again.");
      return false;
    }

    let data, error;

    // 2. DECIDE: Update existing OR Insert new
    if (existingRows && existingRows.length > 0) {
      // REUSE: We found a row! Recycle it.
      // We update the location_id to the NEW spot, reset created_at to NOW, 
      // and ensure checked_out_at is NULL (so they count as active).
      const rowId = existingRows[0].id;

      const response = await supabase
        .from('check_ins')
        .update({
          location_id: locationId,
          created_at: new Date().toISOString(), // Reset the clock
          checked_out_at: null // Make them active again
        })
        .eq('id', rowId)
        .select()
        .single();

      data = response.data;
      error = response.error;

    } else {
      // CREATE: This is a brand new user (first time ever check-in)
      const response = await supabase
        .from('check_ins')
        .insert({
          location_id: locationId,
          client_id: currentClientId,
          created_at: new Date().toISOString(),
          checked_out_at: null
        })
        .select()
        .single();

      data = response.data;
      error = response.error;
    }

    // 3. HANDLE RESULT
    if (error) {
      showErrorMessage("Failed to check in.");
      return false;
    } else {
      setActiveCheckIn(data);
      fetchAndDisplayCounts();
      fetchCheckInCounts();

      // --- NEW: Handle Auto-Checkout Timer ---
      // Clear any existing timers first
      if (autoCheckoutTimerRef.current) clearTimeout(autoCheckoutTimerRef.current);
      if (notificationTimerRef.current) clearTimeout(notificationTimerRef.current);

      if (durationMs && durationMs > 0) {
        // Set timer for the duration
        autoCheckoutTimerRef.current = setTimeout(() => {
          // Time is up! 

          // A. Trigger System Notification (visible outside app)
          // We check permission again just to be safe
          if ("Notification" in window && Notification.permission === "granted") {
            try {
              const notif = new Notification("Study Session Complete", {
                body: "You have been automatically checked out.",
                // Use a generic icon or remove this line if 404ing
                icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PawIcon.png"
              });

              // Optional: Focus window when clicked
              notif.onclick = function () {
                window.focus();
                notif.close();
              };
            } catch (e) {
              console.error("Notification failed:", e);
            }
          }

          // B. Trigger In-App Toast (visible inside app)
          setToastMessage("Time's up! Checking you out now...");
          setTimeout(() => setToastMessage(null), 4000);

          // C. Perform Checkout after short delay (to let user read)
          // notificationTimerRef.current = setTimeout(() => {
          //     handleCheckOut(locationId);
          // }, 3000); // 3 seconds delay after notification

          // C. Perform Checkout IMMEDIATELY (No delay)
          handleCheckOut(locationId);

        }, durationMs);
      }
      // ----------------------------------------

      return true;
    }
  };

  const handleCheckOut = async (locationId) => {
    const currentClientId = getAppClientIdSync();
    if (!currentClientId) return;

    // Clear timers if user manually checks out or auto-checkout runs
    if (autoCheckoutTimerRef.current) clearTimeout(autoCheckoutTimerRef.current);
    if (notificationTimerRef.current) clearTimeout(notificationTimerRef.current);

    // Update the user's row to set checked_out_at to NOW.
    // This removes them from the "Active" count but keeps the row for later recycling.
    const { error } = await supabase
      .from('check_ins')
      .update({ checked_out_at: new Date().toISOString() })
      .eq('client_id', currentClientId)
      // We don't strictly need .eq('location_id') here since a user 
      // only has one row, but it's safe to keep or remove.
      .is('checked_out_at', null);

    if (error) {
      showErrorMessage("Failed to check out.");
    } else {
      setActiveCheckIn(null); // Clear local state
      fetchAndDisplayCounts();
      fetchCheckInCounts();
      setIsModalOpen(false); // Close immediately
    }
  };

  const handleModalClose = () => {
    // Prevent accidental immediate re-open from same tap/click cycle.
    ignoreSheetOpenUntilRef.current = Date.now() + 300;
    setIsModalOpen(false);
  };

  // Ensure the map action sheet never lingers/reopens after auth success.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        // Block marker click-through reopen right after auth closes.
        ignoreSheetOpenUntilRef.current = Date.now() + 1200;
        setIsModalOpen(false);
        setSelectedLocation(null);
      }
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  // Handler for Exit Directions
  const handleExitDirections = () => {
    const map = mapRef.current;
    if (map) {
      // Clear route
      const emptyRoute = {
        'type': 'Feature', 'properties': {},
        'geometry': { 'type': 'LineString', 'coordinates': [] }
      };
      activeRouteGeoJSONRef.current = emptyRoute;
      const routeSource = map.getSource('route');
      if (routeSource) {
        routeSource.setData(emptyRoute);
      }

      // Remove popups and click marker
      if (popupRef.current) { popupRef.current.remove(); popupRef.current = null; }
      if (clickMarkerRef.current) { clickMarkerRef.current.remove(); clickMarkerRef.current = null; }

      setIsRouteActive(false);
      isNavigatingRef.current = false;
      setIsAutoPanEnabled(true);
    }
  };

  return (
    <div style={{ position: "relative", height: "100%", width: "100%", overflow: "hidden" }}>
      {/* Sidebar (Corrected) */}
      <div className="sidebar">

        {/* Your new search form with the clear button */}
        <form onSubmit={handleSearch} className="search-form">
          <div className="input-wrapper">
            <input
              className="search-input"
              style={{ fontSize: '16px' }}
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
          {results.length > 0 && (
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

        <div className="results-note">Results limited to UConn Storrs area.</div>

      </div>

      <div ref={mapContainerRef} className="map-container" />

      {/* Satellite Toggle */}
      <button
        className="map-style-toggle-btn"
        onClick={() => setIsSatellite(!isSatellite)}
        title={isSatellite ? "Switch to Standard Map" : "Switch to Satellite"}
      >
        <img
          src="https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/globe.png"
          alt="Satellite Mode"
        />
      </button>

      {errorMessage && (<div className="error-message">{errorMessage}</div>)}

      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)',
          backgroundColor: '#333', color: 'white', padding: '12px 24px',
          borderRadius: '30px', zIndex: 3000, boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          fontWeight: '600', fontSize: '14px', width: 'max-content'
        }}>
          {toastMessage}
        </div>
      )}

      {/* Exit Directions Button (Above Recenter) */}
      {isRouteActive && (
        <button
          className="exit-directions-button"
          onClick={handleExitDirections}
          title="Exit Directions"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
          <span>Exit</span>
        </button>
      )}

      {/* Recenter Button JSX */}
      {showRecenterButton && (
        <button className="recenter-button" onClick={handleRecenter}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
          <span>Recenter</span>
        </button>
      )}

      {/* Check In Modal */}
      <SpotActionModal
        isOpen={isModalOpen}
        location={selectedLocation}
        userLocation={userLocationRef.current && { lat: userLocationRef.current.latitude, lng: userLocationRef.current.longitude }}
        currentCheckIn={activeCheckIn && activeCheckIn.location_id === (selectedLocation?.id || selectedLocation) ? activeCheckIn : null}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        onClose={handleModalClose}
        initialMode={modalInitialMode}
      />
    </div>
  );
}