// src/App.jsx
import { useState, useLayoutEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import MapPage from "./MapPage";
import FeedPage from "./FeedPage";
import SpotsPage from "./SpotsPage";
import BuildingExplorerPage from "./BuildingExplorerPage";
import ProfilePage from "./ProfilePage";
import CreatePostPage from "./CreatePostPage";
import CalendarPage from "./CalendarPage";
import GroupsPage from "./GroupsPage";
import GroupDetailPage from "./GroupDetailPage";
import { RoutingProvider, useRouting } from "./RoutingContext";
import DirectionsBar from "./DirectionsBar";
import Header from "./Header";
import { ThemeProvider } from "./ThemeContext";
import { SpotBrowserProvider } from "./context/SpotBrowserContext";
import BottomNav from "./components/BottomNav";
import { NotificationProvider } from "./hooks/useNotifications.jsx";
import { SpotsProvider } from "./context/SpotsContext";
import { LocationProvider } from "./context/LocationContext"; // Added Import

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
    <>
      <Header />
      <motion.div
        id="main-scroll-container"
        layoutScroll
        onScroll={handleScroll}
        style={{
          height: "100%",
          boxSizing: "border-box",
          paddingTop: "var(--header-height, 60px)",
          // Only apply padding if NOT on the map page ("/")
          paddingBottom: window.location.pathname === "/" ? "0" : "80px",
          overflowY: "auto"
        }}>
        <AnimatePresence mode="popLayout">
          <LayoutGroup>
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<MapPage />} />
              <Route path="/feed" element={<FeedPage refreshTrigger={feedRefreshTrigger} />} />
              <Route path="/spots" element={<SpotsPage />} />
              {/* Unified Building Explorer */}
              <Route path="/spots/:buildingId" element={<BuildingExplorerPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/create" element={<CreatePostPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/groups" element={<GroupsPage />} />
              <Route path="/groups/:groupId" element={<GroupDetailPage />} />
            </Routes>
          </LayoutGroup>
        </AnimatePresence>

        {/* Show the correct nav bar based on routing state */}
        {isRouting ? <DirectionsBar /> : <BottomNav isVisible={isNavVisible} />}
      </motion.div>
    </>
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