// src/App.jsx
import { useState } from "react";
import { BrowserRouter as Router, Routes, Route, useNavigate } from "react-router-dom";
import MapPage from "./MapPage";
import FeedPage from "./FeedPage";
import SpotsPage from "./SpotsPage";
import SpotDetailPage from "./SpotDetailPage";
import FloorBusyness from "./FloorBusyness"; // <-- NEW: Import
import FloorDetailPage from "./FloorDetailPage"; // <-- NEW: Import
import ProfilePage from "./ProfilePage";
import CreatePostPage from "./CreatePostPage";
import { RoutingProvider, useRouting } from "./RoutingContext"; // <-- 1. IMPORT
import DirectionsBar from "./DirectionsBar"; // <-- 2. IMPORT
import Header from "./Header"; // <-- NEW: Import Header component
import { ThemeProvider } from "./ThemeContext"; // <-- NEW: Import ThemeProvider

function BottomNav({ onCreatePostClick, onPostCreated }) {
  const navigate = useNavigate();

  const buttonStyle = {
    flex: 1,
    textAlign: "center",
    padding: "12px 0",
    cursor: "pointer",
    color: "var(--text-primary)",
    fontWeight: 600,
    fontSize: "0.9rem",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "6px",
    borderRight: "1px solid var(--border-color)",
    backgroundColor: "var(--bg-primary)",
    transition: "background-color 0.2s ease",
  };

  const lastButtonStyle = {
    ...buttonStyle,
    borderRight: "none",
  };

  const barStyle = {
    position: "fixed",
    bottom: 0,
    left: 0,
    right: 0,
    height: "var(--nav-bar-height)",
    backgroundColor: "var(--bg-primary)",
    display: "flex",
    borderTop: "1px solid var(--border-color)",
    zIndex: 2000,
  };

  const navTabs = [
    { path: "/feed", label: "Feed", icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/FeedIcon.png" },
    { path: "/", label: "Map", icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/HomeIconLight.png" },
    { path: "/create", label: "Post", icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PostIcon.png" },
    { path: "/spots", label: "Spots", icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/FeedIconLight.png" },
    { path: "/profile", label: "Profile", icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PersonalIcon.png" },
  ];

  // Determine active tab based on current location
  const getActiveTab = () => {
    const path = window.location.pathname;
    return path === "/" ? "/" : path;
  };

  const activeTab = getActiveTab();

  const getButtonStyle = (path) => {
    const isActive = activeTab === path;
    const baseStyle = path === "/profile" ? lastButtonStyle : buttonStyle;

    return {
      ...baseStyle,
      backgroundColor: isActive ? "var(--button-bg)" : "var(--bg-primary)",
      color: isActive ? "white" : "var(--text-primary)",
    };
  };

  return (
    <div style={barStyle}>
      {navTabs.map((tab) => (
        <div
          key={tab.path}
          style={getButtonStyle(tab.path)}
          onClick={() => navigate(tab.path)}
        >
          {tab.icon && tab.icon.startsWith("http") ? (
            <img
              src={tab.icon}
              alt={tab.label}
              style={{ height: '24px', width: '24px' }}
            />
          ) : tab.icon ? (
            <span style={{ fontSize: "20px" }}>{tab.icon}</span>
          ) : null}
          <span className="nav-text">{tab.label}</span>
        </div>
      ))}
    </div>
  );
}

// --- 3. CREATE A NEW COMPONENT TO HANDLE THE SWITCH ---
function AppLayout() {
  // Get the routing state from our context
  const { isRouting } = useRouting();
  const [feedRefreshTrigger, setFeedRefreshTrigger] = useState(0);

  const handlePostCreated = () => {
    // Trigger a refresh in FeedPage
    setFeedRefreshTrigger((prev) => prev + 1);
  };

  return (
    <>
      <Header /> {/* NEW: Add Header component */}
      <div style={{
        height: "100%", // <-- 1. Make it fill the screen
        boxSizing: "border-box", // <-- 2. Include padding in the height
        paddingTop: "var(--header-height, 60px)", // <-- NEW: Add top padding for header
        paddingBottom: "var(--nav-bar-height, 56px)", // <-- 3. Use your variable
        overflowY: "auto" // <-- 4. Make this container scroll, not the whole page
      }}>
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/feed" element={<FeedPage refreshTrigger={feedRefreshTrigger} />} />
          <Route path="/spots" element={<SpotsPage />} />
          <Route path="/spots/:buildingId" element={<FloorBusyness />} />
          <Route path="/spots/:spotId/floors/:floorId" element={<FloorDetailPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/create" element={<CreatePostPage />} />
        </Routes>

        {/* Show the correct nav bar based on routing state */}
        {isRouting ? <DirectionsBar /> : <BottomNav />}
      </div>
    </>
  );
}

export default function App() {
  return (
    // --- 4. WRAP EVERYTHING IN THE RoutingProvider AND ThemeProvider ---
    <ThemeProvider>
      <RoutingProvider>
        <Router>
          <AppLayout />
        </Router>
      </RoutingProvider>
    </ThemeProvider>
  );
}