// src/App.jsx
import { useState, useLayoutEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import MapPage from "./MapPage";
import FeedPage from "./FeedPage";
import SpotsPage from "./SpotsPage";
import { RoutingProvider, useRouting } from "./RoutingContext"; // <-- 1. IMPORT
import DirectionsBar from "./DirectionsBar"; // <-- 2. IMPORT

function BottomNav() {
  const navigate = useNavigate();
  // ... (buttonStyle and barStyle are unchanged)
  const buttonStyle = {
    flex: 1,
    textAlign: "center",
    padding: "12px 0",
    cursor: "pointer",
    color: "black",
    fontWeight: 600,
    fontSize: "1rem",
    display: "flex", // Added for image centering
    justifyContent: "center", // Added for image centering
    alignItems: "center", // Added for image centering
    gap: "6px", // <-- ADDED: Creates space between image and text
  };
  const barStyle = {
    position: "fixed",
    bottom: 0,
    left: 0,
    right: 0,
    height: "var(--nav-bar-height)",
    backgroundColor: "white",
    display: "flex",
    borderTop: "1px solid #e0e0e0",
    zIndex: 2000,
  };

  return (
    <div style={barStyle}>
      <div style={buttonStyle} onClick={() => navigate("/")}>
        <img
          src="https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/HomeIconLight.png"
          alt="Map"
          style={{ height: '24px', width: '24px' }}
        />
        {/* ADDED THIS SPAN */}
        <span className="nav-text">Map</span>
      </div>

      <div style={buttonStyle} onClick={() => navigate("/feed")}>
        <img
          src="https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/FeedIcon.png"
          alt="Feed"
          style={{ height: '30px', width: '30px' }}
        />
        <span className="nav-text"> Feed</span>
      </div>
      <div style={buttonStyle} onClick={() => navigate("/spots")}>
        <img
          src="https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/FeedIconLight.png"
          alt="Spots"
          style={{ height: '24px', width: '24px' }}
        />
        <span className="nav-text"> Spots</span>
      </div>
    </div>
  );
}

// --- 3. CREATE A NEW COMPONENT TO HANDLE THE SWITCH ---
function AppLayout() {
  // Get the routing state from our context
  const { isRouting } = useRouting();
  const [feedRefreshTrigger, setFeedRefreshTrigger] = useState(0);
  const [isNavVisible, setIsNavVisible] = useState(true);
  const [scrollTimer, setScrollTimer] = useState(null);
  const location = useLocation();

  const handleScroll = () => {
    // Hide nav while scrolling
    setIsNavVisible(false);

    // Clear existing timer
    if (scrollTimer) {
      clearTimeout(scrollTimer);
    }

    // Show nav again after scrolling stops (paused)
    const newTimer = setTimeout(() => {
      setIsNavVisible(true);
    }, 350); // 350ms pause - balanced to prevent flickering during micro-pauses

    setScrollTimer(newTimer);
  };

  // Scroll Restoration Logic
  useLayoutEffect(() => {
    // If we are navigating to /spots, let SpotsPage handle manual restoration
    if (location.pathname === '/spots') return;

    // Otherwise, scroll to top
    const scrollContainer = document.getElementById('main-scroll-container');
    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    }
  }, [location.pathname]);

  return (
    <div style={{
      height: "100%", // <-- 1. Make it fill the screen
      boxSizing: "border-box", // <-- 2. Include padding in the height
      paddingBottom: "var(--nav-bar-height, 56px)", // <-- 3. Use your variable
      overflowY: "auto" // <-- 4. Make this container scroll, not the whole page
    }}>
      <Routes>
        <Route path="/" element={<MapPage />} />
        <Route path="/feed" element={<FeedPage />} />
        <Route path="/spots" element={<SpotsPage />} />
      </Routes>

      {/* Show the correct nav bar based on routing state */}
      {isRouting ? <DirectionsBar /> : <BottomNav />}
    </div>
  );
}

export default function App() {
  return (
    // --- 4. WRAP EVERYTHING IN THE RoutingProvider AND ThemeProvider ---
    <ThemeProvider>
      <LocationProvider>
        <RoutingProvider>
          <SpotBrowserProvider>
            <SpotsProvider>
              <NotificationProvider>
                <Router>
                  <AppLayout />
                </Router>
              </NotificationProvider>
            </SpotsProvider>
          </SpotBrowserProvider>
        </RoutingProvider>
      </LocationProvider>
    </ThemeProvider>
  );
}