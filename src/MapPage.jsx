// src/MapPage.jsx
import { useEffect, useRef, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./index.css";

const MAPTILER_KEY = "kFU6mZVWkRPSa2mW4N5l";
const UCONN_CENTER = [-72.2530, 41.8077];
const UCONN_BBOX = [-72.275, 41.795, -72.230, 41.820];

export default function MapPage() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const resultMarkersRef = useRef([]);
  const clickMarkerRef = useRef(null);
  const popupRef = useRef(null);
  const userLocationMarkerRef = useRef(null);
  const watchIdRef = useRef(null);
  const [errorMessage, setErrorMessage] = useState("");
  const isNavigatingRef = useRef(false);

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
    const html = `<div class="popup-html">
                    <strong>${escapeHtml(title)}</strong>
                    ${subtitle ? `<div style="font-size:12px;color:#333">${escapeHtml(subtitle)}</div>` : ""}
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
  // --- END UNCHANGED FUNCTIONS ---


  // Main map initialization and event listeners
  useEffect(() => {
    if (mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: `https://api.maptiler.com/maps/openstreetmap/style.json?key=${MAPTILER_KEY}`,
      center: UCONN_CENTER,
      zoom: 15.5,
      minZoom: 0,
      maxZoom: 18,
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
    map.on("load", async () => {
      try { map.resize(); } catch (e) {}
      
      // We removed 'else' so this *always* runs on load
      if (navigator.geolocation) {
        watchIdRef.current = navigator.geolocation.watchPosition(
          (position) => {
            const { longitude, latitude } = position.coords; 
            const map = mapRef.current; if (!map) return; 
            const userCoords = [longitude, latitude];

  	         if (!userLocationMarkerRef.current) { 
              const el = document.createElement('div'); el.innerHTML = '👤'; el.style.fontSize = '24px'; el.style.padding='4px'; el.style.textShadow='0 0 4px white, 0 0 4px white'; el.style.backgroundColor='rgba(255,255,255,0.7)'; el.style.borderRadius='50%';
              userLocationMarkerRef.current = new maplibregl.Marker(el).setLngLat(userCoords).setPopup(new maplibregl.Popup({offset: 25}).setHTML("<strong>Your Location</strong>")).addTo(map);
              
              if (isAutoPanEnabledRef.current) {
                map.flyTo({ center: userCoords, zoom: 16, essential: true });
              }
            }
            else { 
            	userLocationMarkerRef.current.setLngLat(userCoords); 
            }
            
            // This check correctly stops the map from moving when you don't want it to
            if (isAutoPanEnabledRef.current && !isUserInteractingRef.current) {
              map.panTo(userCoords);
            }
            
            updateRecenterButtonVisibility();
          },
          (error) => { console.warn(`Geolocation error: ${error.message}`); },
          { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
        );
      }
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

  // useEffect dependencies (Unchanged from last time, this is correct)
  }, []);

  // --- NEW EFFECT TO HANDLE SPOT NAVIGATION ---
  useEffect(() => {
    const map = mapRef.current;
    
    // Do nothing if map isn't ready or there's no spot to find
    if (!map || !location.state?.spotToFind) {
      return;
    }

    // This is the logic moved from map.on("load")
    const { name, coords } = location.state.spotToFind;
    const [lng, lat] = coords;
    
    setIsAutoPanEnabled(false); // Stop auto-pan
    
    // --- THIS IS THE REAL FIX ---
    // Set a flag to prevent click event
    isNavigatingRef.current = true;
    map.flyTo({ center: coords, zoom: 17, essential: true });

    // Listen for the *very next* time the map finishes moving
    map.once('moveend', () => {
      // Clear the flag *after* the flight is complete
      isNavigatingRef.current = false;
    });
    // --- END FIX ---

    if (popupRef.current) popupRef.current.remove();
    if (clickMarkerRef.current) clickMarkerRef.current.remove();

  	clickMarkerRef.current = new maplibregl.Marker({ color: "red" }).setLngLat(coords).addTo(map);

  	// Fetch address and *then* create popup
  	let address = `Coords: ${lat.toFixed(5)}, ${lng.toFixed(5)}`; // Fallback
  	const addrUrl = `https://api.maptiler.com/geocoding/${lng},${lat}.json?key=${MAPTILER_KEY}`;
  	
  	fetch(addrUrl)
      .then(response => response.json())
      .then(data => {
        address = data?.features?.[0]?.place_name || address;
      })
      .catch(err => {
        console.error("Reverse geocode failed for spot nav:", err);
      })
      .finally(() => {
        // Create popup *after* fetch (or on fail)
        popupRef.current = createPopup(lng, lat, name, address);
      	popupRef.current.addTo(map);
      });

  	// Clear the location state so this doesn't run again
  	navigate(location.pathname, { replace: true, state: {} });

  }, [location.state, navigate]); // <-- This hook *does* depend on location.state



  // --- ALL SEARCH FUNCTIONS (UNCHANGED) ---
  const clearResultMarkers = () => {
    resultMarkersRef.current.forEach((marker) => marker.remove());
    resultMarkersRef.current = [];
  };
  const handleSearch = async (e) => {
    e?.preventDefault?.(); const q = query.trim(); if (!q) return;
    if (clickMarkerRef.current) { clickMarkerRef.current.remove(); clickMarkerRef.current = null; } if (popupRef.current) { popupRef.current.remove(); popupRef.current = null; }
    const bboxParam = UCONN_BBOX.join(","); const proximityParam = UCONN_CENTER.join(","); const typesParam = "poi,address"; const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(q)}.json?key=${MAPTILER_KEY}&limit=8&bbox=${bboxParam}&proximity=${proximityParam}&types=${typesParam}`;
    try {
        const resp = await fetch(url); if (!resp.ok) throw new Error(`Geocoding error ${resp.status}`); const data = await resp.json(); const feats = (data.features || []).slice(0, 8);
        setResults(feats); clearResultMarkers(); const map = mapRef.current; if (!map) return;
        feats.forEach((f, idx) => {
            const [lon, lat] = f.geometry.coordinates; const placeName = f.text || "Result"; const fullAddress = f.place_name || "";
            const popup = createPopup(lon, lat, placeName, fullAddress);
            const marker = new maplibregl.Marker({ color: "#007bff" }).setLngLat([lon, lat]).setPopup(popup).addTo(map); resultMarkersRef.current.push(marker);
        });
        if (feats.length > 0) { const [lon, lat] = feats[0].geometry.coordinates; map.flyTo({ center: [lon, lat], zoom: 17, essential: true }); if (resultMarkersRef.current[0]) { resultMarkersRef.current[0].togglePopup(); popupRef.current = resultMarkersRef.current[0].getPopup(); } }
    } catch (err) { console.error("Search error:", err); setResults([]); }
  };
  const handleResultClick = (feature) => {
    const map = mapRef.current; if (!map) return; const [lon, lat] = feature.geometry.coordinates;
    if (clickMarkerRef.current) { clickMarkerRef.current.remove(); clickMarkerRef.current = null; } map.flyTo({ center: [lon, lat], zoom: 17, essential: true });
    const markerIndex = results.findIndex(r => r.id === feature.id); const targetMarker = markerIndex !== -1 ? resultMarkersRef.current[markerIndex] : null;
    if (targetMarker) { if (popupRef.current) popupRef.current.remove(); targetMarker.togglePopup(); popupRef.current = targetMarker.getPopup(); }
    else { if (popupRef.current) popupRef.current.remove(); const placeName = feature.text || "Result"; const fullAddress = feature.place_name || ""; popupRef.current = createPopup(lon, lat, placeName, fullAddress); popupRef.current.addTo(map); }
  };
  // --- END SEARCH FUNCTIONS ---

  // --- Recenter Function (This is the "cancel spot" version) ---
  const handleRecenter = () => {
    const map = mapRef.current;
    const userMarker = userLocationMarkerRef.current;
    if (map && userMarker) {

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
      map.flyTo({ center: [userCoords.lng, userCoords.lat], zoom: 16 });
      setShowRecenterButton(false);
      isUserInteractingRef.current = false;
      setIsAutoPanEnabled(true); // Re-enables auto-pan
    }
  };

  return (
    <div style={{ position: "relative", height: "100vh", width: "100vw" }}>
      {/* Sidebar (Unchanged) */}
      <div className="sidebar">
          <form onSubmit={handleSearch} className="search-form"> <input className="search-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search campus (library, coffee...)" /> <button className="search-button" type="submit">Search</button> </form>
          <div className="results-container"> {results.length === 0 ? ( <div className="no-results">No results yet. Search the campus or click the map.</div> ) : ( <ul className="results-list"> {results.map((r, i) => ( <li key={r.id || i} className="search-result-item" onClick={() => handleResultClick(r)}> <div className="result-title">{r.text}</div> <div className="result-sub">{r.place_name}</div> </li> ))} </ul> )} </div>
          <div className="results-note">Results limited to UConn Storrs area.</div>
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