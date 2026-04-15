// src/App.jsx
import { useState, useLayoutEffect, useEffect, useRef, useCallback } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import MapPage from "./pages/MapPage";
import FeedPage from "./pages/FeedPage";
import SpotsPage from "./pages/SpotsPage";
import BuildingExplorerPage from "./pages/BuildingExplorerPage";
import ProfilePage from "./pages/ProfilePage";
import CreatePostPage from "./pages/CreatePostPage";
import GroupsPage from "./pages/GroupsPage";
import GroupDetailPage from "./pages/GroupDetailPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import { RoutingProvider, useRouting } from "./RoutingContext";
import DirectionsBar from "./features/maps/components/DirectionsBar";
import Header from "./Header";
import { ThemeProvider } from "./ThemeContext";
import { SpotBrowserProvider } from "./features/spots/context/SpotBrowserContext";
import BottomNav from "./components/BottomNav";
import { NotificationProvider } from "./features/profile/hooks/useNotifications.jsx";
import { SpotsProvider } from "./features/spots/context/SpotsContext";
import { LocationProvider } from "./features/maps/context/LocationContext"; // Added Import
import { FavoritesProvider } from "./features/spots/context/FavoritesContext";

// --- 3. CREATE A NEW COMPONENT TO HANDLE THE SWITCH ---
function AppLayout() {
  // Get the routing state from our context
  const { isRouting } = useRouting();
  const [feedRefreshTrigger, setFeedRefreshTrigger] = useState(0);
  const [isNavVisible, setIsNavVisible] = useState(true);
  const lastScrollTopRef = useRef(0);
  const scrollTimeoutRef = useRef(null);
  const suppressHideUntilRef = useRef(0);
  const location = useLocation();

  // Scroll Restoration Logic
  useLayoutEffect(() => {
    // If we are navigating to /spots, let SpotsPage handle manual restoration
    if (location.pathname === '/spots') return;

    const scrollContainer = document.getElementById('main-scroll-container');
    if (scrollContainer) {
      if (location.hash) {
        // Simple delay to allow layout to settle before scrolling to hash
        setTimeout(() => {
          const el = document.getElementById(location.hash.substring(1));
          if (el) {
            // Scroll element into view with a slight offset
            scrollContainer.scrollTo({
              top: el.offsetTop - 80,
              behavior: 'smooth'
            });
          }
        }, 300);
      } else {
        // Otherwise, scroll to top
        scrollContainer.scrollTop = 0;
      }
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    setIsNavVisible(true);
    lastScrollTopRef.current = 0;
    suppressHideUntilRef.current = Date.now() + 220;
  }, [location.pathname]);

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  const handleScroll = useCallback((event) => {
    if (isRouting) {
      if (!isNavVisible) setIsNavVisible(true);
      return;
    }

    const currentScrollTop = event.currentTarget.scrollTop;

    if (Date.now() < suppressHideUntilRef.current) {
      if (!isNavVisible) setIsNavVisible(true);
      lastScrollTopRef.current = currentScrollTop;
      return;
    }

    const isNearTop = currentScrollTop < 24;
    const scrollDelta = currentScrollTop - lastScrollTopRef.current;
    const isMeaningfulScroll = Math.abs(scrollDelta) > 1.5;

    if (isNearTop) {
      if (!isNavVisible) setIsNavVisible(true);
    } else if (isMeaningfulScroll) {
      if (isNavVisible) setIsNavVisible(false);
    }

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = setTimeout(() => {
      setIsNavVisible(true);
    }, 210);

    lastScrollTopRef.current = currentScrollTop;
  }, [isNavVisible, isRouting]);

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
          paddingBottom: location.pathname === "/" ? "0" : "80px",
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
              <Route path="/groups" element={<GroupsPage />} />
              <Route path="/groups/:groupId" element={<GroupDetailPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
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
              <FavoritesProvider>
                <NotificationProvider>
                  <Router>
                    <AppLayout />
                  </Router>
                </NotificationProvider>
              </FavoritesProvider>
            </SpotsProvider>
          </SpotBrowserProvider>
        </RoutingProvider>
      </LocationProvider>
    </ThemeProvider>
  );
}