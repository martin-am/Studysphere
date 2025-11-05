// src/MapPage.jsx
import { useEffect, useRef, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./index.css";
import { studySpots } from './studySpotsData';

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
      : ""; // If title is invalid, this is just an empty string

    const subtitleHtml = hasValidSubtitle
      ? `<div style="font-size:12px;color:#333;${hasValidTitle ? 'margin-top:2px;' : ''}">${escapeHtml(subtitle)}</div>`
      : ""; // If subtitle is invalid, this is an empty string
    
    // 4. Combine them. The layout will be clean even if one is missing.
    const html = `<div class="popup-html">
                    ${titleHtml}
                    ${subtitleHtml}
                  </div>`;
                  
    const popup = new maplibregl.Popup({ offset: 12 })
      .setLngLat([lng, lat])
      .setHTML(html);

    popup.on("close", () => {
      if (popupRef.current === popup && clickMarkerRef.current) {
        clickMarkerRef.current.remove();
        clickMarkerRef.current = null;
      }
      popupRef.current = null;
    });

    return popup;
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
    try { map.touchZoomRotate.disableRotation(); } catch(e) {}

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

    // map.on("load") (This block is now ONLY for geolocation)
    // map.on("load", async () => {
    //   try { map.resize(); } catch (e) {}
    //   setIsMapLoaded(true);
      
    //   // We removed 'else' so this *always* runs on load
    //   if (navigator.geolocation) {
    //     watchIdRef.current = navigator.geolocation.watchPosition(
    //       (position) => {
    //         const { longitude, latitude } = position.coords; 
    //         const map = mapRef.current; if (!map) return; 
    //         const userCoords = [longitude, latitude];

  	//          if (!userLocationMarkerRef.current) { 
    //           const el = document.createElement('div'); el.innerHTML = '👤'; el.style.fontSize = '24px'; el.style.padding='4px'; el.style.textShadow='0 0 4px white, 0 0 4px white'; el.style.backgroundColor='rgba(255,255,255,0.7)'; el.style.borderRadius='50%';
    //           userLocationMarkerRef.current = new maplibregl.Marker(el).setLngLat(userCoords).setPopup(new maplibregl.Popup({offset: 25}).setHTML("<strong>Your Location</strong>")).addTo(map);
              
    //           // Initial Location Zoom
    //           if (isAutoPanEnabledRef.current) {
    //             map.flyTo({ center: userCoords, zoom: 17, essential: true });
    //           }
    //         }
    //         else { 
    //         	userLocationMarkerRef.current.setLngLat(userCoords); 
    //         }
            
    //         // This check correctly stops the map from moving when you don't want it to
    //         if (isAutoPanEnabledRef.current && !isUserInteractingRef.current) {
    //           map.panTo(userCoords);
    //         }
            
    //         updateRecenterButtonVisibility();
    //       },
    //       (error) => { console.warn(`Geolocation error: ${error.message}`); },
    //       { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    //     );
    //   }
    // map.on("load") (Now checks permission and adds route layer)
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

      // --- ADD CUSTOM SPOT MARKERS (Simplified, No Animation) ---
      studySpots.forEach(spot => {
        const [lng, lat] = spot.coords;

        // 1. Create the custom HTML element
        const el = document.createElement('div');
        el.className = 'spot-marker';
        el.style.backgroundImage = `url(${spot.imageUrl})`;

        // 2. Create the MapLibre marker
        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([lng, lat])
          .addTo(map);

        // 3. Attach the click listener
        el.addEventListener('click', async (e) => {
          e.stopPropagation(); // Prevent the map's click event

          // Clear any existing popup/marker
          if (popupRef.current) popupRef.current.remove();
          if (clickMarkerRef.current) clickMarkerRef.current.remove(); 

          // Clear any route line
          const routeSource = map.getSource('route');
          if (routeSource) {
            routeSource.setData({
              'type': 'Feature', 'properties': {},
              'geometry': { 'type': 'LineString', 'coordinates': [] }
            });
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

          // Create and show the popup
          popupRef.current = createPopup(lng, lat, spot.name, address);
         popupRef.current.addTo(map);

          // Fly to the marker's location
          map.flyTo({ center: [lng, lat], zoom: 16, essential: true });
    	  });

        // 4. Store the marker
        spotMarkersRef.current.push(marker);
     });
      // --- END CUSTOM SPOT MARKERS ---
    }); // End map.on("load")


    // Map click handler (This is the fixed version)
    // Map click handler (This is the fixed version)
    map.on("click", async (e) => {
      // --- THIS IS THE FIX ---
      // If we are navigating from a spot, ignore this click
      if (isNavigatingRef.current) {
        return;
      }
      // If the click was on any marker, do nothing.
      if (e.originalEvent.target.closest('.maplibregl-marker')) {
        return;
      }
      // --- END FIX ---

      const { lng, lat } = e.lngLat; if (!map) return;

      // --- ADD THIS BLOCK ---
      // Clear any existing route line
      const routeSource = map.getSource('route');
      if (routeSource) {
        routeSource.setData({
          'type': 'Feature', 'properties': {},
          'geometry': { 'type': 'LineString', 'coordinates': [] }
        });
      }
      // --- END OF ADDED BLOCK ---
      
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
    }); // End map.on("click")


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

  // --- NEW EFFECT TO START GEOLOCATION (THE BLUE DOT) ---
  useEffect(() => {
    // This function contains the logic to start watching
    const startWatching = () => {
      if (watchIdRef.current) return; // Don't start twice
      
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const { longitude, latitude } = position.coords; 
          const map = mapRef.current; if (!map) return; 
          const userCoords = [longitude, latitude];

          if (!userLocationMarkerRef.current) { 
            const el = document.createElement('div'); el.innerHTML = '👤'; el.style.fontSize = '24px'; el.style.padding='4px'; el.style.textShadow='0 0 4px white, 0 0 4px white'; el.style.backgroundColor='rgba(255,255,255,0.7)'; el.style.borderRadius='50%';
            userLocationMarkerRef.current = new maplibregl.Marker(el).setLngLat(userCoords).setPopup(new maplibregl.Popup({offset: 25}).setHTML("<strong>Your Location</strong>")).addTo(map);
            
            // Only flyTo on the *very first* time
            if (isAutoPanEnabledRef.current && !location.state?.id) {
              map.flyTo({ center: userCoords, zoom: 17, essential: true });
            }
          }
          else { 
            userLocationMarkerRef.current.setLngLat(userCoords); 
          }
          
          if (isAutoPanEnabledRef.current && !isUserInteractingRef.current) {
            map.panTo(userCoords);
          }
          
          updateRecenterButtonVisibility();
        },
        (error) => { console.warn(`watchPosition error: ${error.message}`); },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    };

    // --- THIS IS THE NEW LOGIC ---
    if (geoPermissionStatus === 'granted') {
      // 1. Permission is already granted: just start watching.
      startWatching();
    } else if (geoPermissionStatus === 'prompt') {
      // 2. Permission is 'prompt': We must *ask* for it.
      // We ask by requesting the location one time. This triggers the browser popup.
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // User clicked "Allow".
          // The 'onchange' listener (in map.on("load")) will
          // set the status to 'granted', which re-runs this hook.
          // We also call startWatching() here to make sure it starts.
          startWatching();
        },
        (error) => {
          // User clicked "Block".
          console.warn(`Initial geolocation error: ${error.message}`);
          // The 'onchange' listener will set status to 'denied' and
          // this hook will re-run, but no action will be taken.
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }
    // 3. If status is 'denied' or 'unsupported', we do nothing.
    // --- END NEW LOGIC ---

  }, [geoPermissionStatus, location.state?.id]);


// --- NEW EFFECT TO HANDLE SPOT NAVIGATION (WITH OPENROUTESERVICE) ---
  // useEffect(() => {
  //   const map = mapRef.current;
    
  //   // Do nothing if map isn't ready or there's no spot to find
  //   if (!map || !isMapLoaded || !location.state?.spotToFind) {
  //     return;
  //   }

  //   // 1. Clear any existing route from the map
  //   const routeSource = map.getSource('route');
  //   if (routeSource) {
  //     routeSource.setData({
  //       'type': 'Feature', 'properties': {},
  //       'geometry': { 'type': 'LineString', 'coordinates': [] }
  //     });
  //   }

  //   // 2. Get spot data
  //   const { name, coords } = location.state.spotToFind;
  //   const [spotLng, spotLat] = coords;
    
  //   setIsAutoPanEnabled(false); // Stop auto-pan
  //   isNavigatingRef.current = true; // Set flag to prevent click

  //   // 3. Get user location
  //   const userMarker = userLocationMarkerRef.current;

  //   // 4. Define function to run *after* route/fly-to is handled
  //   const showSpotDetails = () => {
  //     // Fetch address (this part is still Maptiler, which is correct)
  //     let address = `Coords: ${spotLat.toFixed(5)}, ${spotLng.toFixed(5)}`;
  //     const addrUrl = `https://api.maptiler.com/geocoding/${spotLng},${spotLat}.json?key=${MAPTILER_KEY}`;
      
  //     fetch(addrUrl)
  //       .then(response => response.json())
  //       .then(data => {
  //         address = data?.features?.[0]?.place_name || address;
  //       })
  //       .catch(err => {
  //         console.error("Reverse geocode failed for spot nav:", err);
  //       })
  //       .finally(() => {
  //         // Create popup *after* fetch (or on fail)
  //         if (popupRef.current) popupRef.current.remove();
  //         if (clickMarkerRef.current) clickMarkerRef.current.remove();
  //         clickMarkerRef.current = new maplibregl.Marker({ color: "red" }).setLngLat(coords).addTo(map);
  //         popupRef.current = createPopup(spotLng, spotLat, name, address);
  //         popupRef.current.addTo(map);
  //       });

  //     // Clear the location state
  //     // navigate(location.pathname, { replace: true, state: {} });
  //   };

  //   // 5. Try to fetch and draw the route using openrouteservice
  //   if (userMarker) {
  //     const userCoords = userMarker.getLngLat();
  //     const { lng: userLng, lat: userLat } = userCoords;
      
  //     // --- THIS IS THE CORRECTED API CALL ---
  //     const url = `https://api.openrouteservice.org/v2/directions/foot-walking/geojson`;
  //     const body = JSON.stringify({
  //       // openrouteservice expects [lng, lat] format
  //       "coordinates": [ [userLng, userLat], [spotLng, spotLat] ]
  //    });

  //     fetch(url, {
  //       method: 'POST',
  //       headers: {
  //         'Accept': 'application/json, application/geo+json, application/gpx+xml, img/png; charset=utf-8',
  //         'Content-Type': 'application/json',
  //         'Authorization': OPENROUTE_KEY // Use your new key here
  //       },
  //       body: body
  //     })
  //       .then(response => {
  //         if (!response.ok) throw new Error("Route not found");
  //        return response.json();
  //       })
  //       .then(data => {
  //         if (data.features && data.features.length > 0) {
  //           const geometry = data.features[0].geometry; // The line data
  //         	map.getSource('route').setData(geometry); // Draw line

  //         	// Fit map to route
  //          const bounds = new maplibregl.LngLatBounds();
  //         	geometry.coordinates.forEach(coord => bounds.extend(coord));
  //         	map.fitBounds(bounds, {
  //         	  padding: { top: 150, bottom: 100, left: 100, right: 100 }, // Add padding
  // 	           essential: true
  //         	});
  //         } else {
  //           throw new Error("No routes in response");
  //         }
  //       })
  //       .catch(err => {
  //         console.error("Routing error:", err);
  //        showErrorMessage("Could not fetch route. Showing spot only.");
  //         map.flyTo({ center: coords, zoom: 17, essential: true });
  //       })
  // 	   .finally(() => {
  //         showSpotDetails(); // Show popup/marker
  //      // Listen for map move to end, then clear flag
  //         map.once('moveend', () => { isNavigatingRef.current = false; });
  //       });

  //   } else {
  //     // No user location, just fly to spot
  // 	showErrorMessage("Your location not found. Showing spot only.");
  // 	map.flyTo({ center: coords, zoom: 17, essential: true });
  //    showSpotDetails();
  // 	map.once('moveend', () => { isNavigatingRef.current = false; });
  // }

  // }, [location.state?.id, navigate, isMapLoaded]); // <-- This hook *does* depend on location.state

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