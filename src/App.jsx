// src/App.jsx
import { BrowserRouter as Router, Routes, Route, useNavigate } from "react-router-dom";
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
      <div style={buttonStyle} onClick={() => navigate("/")}>🗺️ Map</div>
      <div style={buttonStyle} onClick={() => navigate("/feed")}>📰 Feed</div>
      <div style={buttonStyle} onClick={() => navigate("/spots")}>📍 Spots</div>
    </div>
  );
}

// --- 3. CREATE A NEW COMPONENT TO HANDLE THE SWITCH ---
function AppLayout() {
  // Get the routing state from our context
  const { isRouting } = useRouting();

  return (
    <div style={{ paddingBottom: "56px" }}>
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
    // --- 4. WRAP EVERYTHING IN THE RoutingProvider ---
    <RoutingProvider>
      <Router>
        <AppLayout />
      </Router>
    </RoutingProvider>
  );
}