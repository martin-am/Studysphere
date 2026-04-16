import { useState, useEffect, useMemo, useRef } from 'react'; // Added useRef
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { supabase } from '../supabaseClient';
import { getCurrentUser } from '../services/authService';
import { useUserCheckIn } from '../features/maps/hooks/useUserCheckIn';
// import { floorSpots as allSpotsData } from './floorSpotsData'; // Deprecated
// import { studySpots } from './studySpotsData'; // Import building data
import { useSpots } from '../features/spots/context/SpotsContext';

import FloorSelector from '../features/spots/components/FloorSelector';
import SpotBrowser from '../features/spots/components/SpotBrowser';
import SpotDetailsSheet from '../features/spots/components/SpotDetailsSheet';
import SpotActionModal from '../features/spots/components/SpotActionModal';
import SpotCarousel from '../features/spots/components/SpotCarousel'; // Fallback / Mobile specific
import { useFavorites } from '../features/spots/hooks/useFavorites';
import AmenityIcon from '../features/spots/components/AmenityIcon';
import AuthRequiredModal from '../components/AuthRequiredModal';
import ImageViewer from '../components/ImageViewer';
import { useLocationContext } from '../features/maps/context/LocationContext';

export default function BuildingExplorerPage() {
    const { buildingId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const handleBackFromBuilding = () => {
        if (location.state?.fromSpotsList) {
            navigate('/spots', { state: { skipSpotSharedLayout: true } });
        } else {
            navigate(-1);
        }
    };

    const goToRecommendSpot = () => {
        navigate('/spots', { state: { openRecommendSpot: true } });
    };

    const [user, setUser] = useState(null);
    const [selectedFloorId, setSelectedFloorId] = useState(null);
    const [selectedSpot, setSelectedSpot] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [rooms, setRooms] = useState([]);

    // Animation Physics
    const shouldReduceMotion = useReducedMotion();
    const springTransition = { type: 'spring', stiffness: 350, damping: 30 };

    // UI State
    const [isDesktop, setIsDesktop] = useState(window.innerWidth > 768);
    const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
    const [isHeroImageViewerOpen, setIsHeroImageViewerOpen] = useState(false);
    const [showAuthModal, setShowAuthModal] = useState(false);

    // Check-in Hook
    const { activeCheckIn, handleCheckIn, handleCheckOut } = useUserCheckIn();

    // Favorites Hook
    const { favorites, toggleFavorite, isAuthed } = useFavorites();

    // Location (From Context - Cached & Live)
    const { location: userLocation } = useLocationContext();

    // Timers for Auto-Checkout (NEW)
    const autoCheckoutTimerRef = useRef(null);
    const [toastMessage, setToastMessage] = useState(null);

    // Data Parsing
    const { spots, loading: spotsLoading } = useSpots();
    const buildingIdInt = parseInt(buildingId) || 1; // Default to 1 (Homer Babbidge)
    const enableSharedLayout = location.state?.fromSpotsList === true;
    const isCheckedIntoCurrentBuilding = Number(activeCheckIn?.location_id) === Number(buildingIdInt);

    // Fallback object while loading or if not found
    const fallbackSpot = {
        id: buildingIdInt,
        name: "Loading...",
        imageUrl: "",
        busynessPercentage: 0,
        amenities: {}
    };

    const buildingData = useMemo(() => {
        return spots.find(b => Number(b.id) === Number(buildingIdInt)) || (spots.length > 0 ? spots[0] : fallbackSpot);
    }, [spots, buildingIdInt]);

    // Generate floors dynamically based on buildingData.totalFloors
    const floors = useMemo(() => {
        const total = buildingData.totalFloors || 1;
        const floorList = Array.from({ length: total }, (_, i) => ({
            id: (i + 1).toString(),
            label: `Floor ${i + 1}`,
            dbFloorId: `Floor_${i + 1}` // Legacy support if needed
        }));

        if (buildingData.has_basement) {
            floorList.unshift({
                id: "0",
                label: "Basement",
                dbFloorId: "Floor_0"
            });
        }

        return floorList;
    }, [buildingData.totalFloors, buildingData.has_basement]);

    // Set default floor on mount or when building changes
    useEffect(() => {
        if (!selectedFloorId || !floors.find(f => f.id === selectedFloorId)) {
            if (floors.length > 0) {
                setSelectedFloorId(floors[0].id);
            }
        }
    }, [floors, selectedFloorId]);

    // Layout Responsive Listener
    useEffect(() => {
        const handleResize = () => setIsDesktop(window.innerWidth > 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        getCurrentUser().then(setUser);
    }, []);

    // NEW: Fetch all rooms from DB
    useEffect(() => {
        const fetchRooms = async () => {
            // Optimistic load from cache
            const cacheKey = `rooms_cache_${buildingIdInt}`;
            const cached = localStorage.getItem(cacheKey);

            if (cached) {
                setRooms(JSON.parse(cached));
            }

            const { data, error } = await supabase
                .from('rooms')
                .select('*')
                .eq('spot_id', buildingIdInt);

            if (data) {
                // Transform to UI format with temporary defaults
                let formattedRooms = data.map(r => ({
                    id: r.room_id,
                    buildingId: r.spot_id,
                    floorCode: r.floor_level, // Used floor_level here as requested
                    floorId: r.floor_level, // ADDED: Required by SpotDetailsSheet & ReviewForm
                    name: r.name,
                    description: r.description || "Community reported spot",
                    imageUrl: r.image_url || "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800",
                    tags: r.tags || [],
                    amenities: r.amenities || [],
                    avgRating: r.avg_rating || 0, // Will update below
                    reviewCount: r.review_count || 0, // Will update below
                    currentStatus: r.current_status,
                    roomId: r.room_id,
                    isOfficial: r.is_official || false,
                    isDynamic: !r.description
                }));

                // --- FETCH REAL STATS ---
                const roomIds = formattedRooms.map(r => r.roomId);
                if (roomIds.length > 0) {
                    const { data: reviewsData } = await supabase
                        .from('reviews')
                        .select('room_id, rating_outlets, rating_temperature, rating_bathroom, rating_food')
                        .in('room_id', roomIds);

                    if (reviewsData) {
                        const stats = {}; // { roomId: { count, totalRating } }
                        reviewsData.forEach(rev => {
                            if (!stats[rev.room_id]) stats[rev.room_id] = { count: 0, sum: 0 };

                            // Calc average for this review
                            const ratings = [rev.rating_outlets, rev.rating_temperature, rev.rating_bathroom, rev.rating_food].filter(v => v);
                            const avg = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;

                            stats[rev.room_id].count++;
                            stats[rev.room_id].sum += avg;
                        });

                        formattedRooms = formattedRooms.map(r => {
                            const s = stats[r.roomId];
                            if (s) {
                                return {
                                    ...r,
                                    reviewCount: s.count,
                                    avgRating: s.count > 0 ? (s.sum / s.count).toFixed(1) : 0
                                };
                            }
                            return { ...r, reviewCount: 0, avgRating: 0 }; // If no reviews found, set to 0
                        });
                    }
                }

                // Update cache
                localStorage.setItem(cacheKey, JSON.stringify(formattedRooms));

                // Only update state if data changed (deep comparison not needed for now, just set it)
                setRooms(formattedRooms);
            }
        };
        fetchRooms();

        // Real-time subscription for room updates
        const channel = supabase
            .channel(`rooms-status-${buildingIdInt}`)
            .on('postgres_changes', {
                event: '*', // Listen for INSERT and UPDATE
                schema: 'public',
                table: 'rooms',
                filter: `spot_id=eq.${buildingIdInt}`
            }, (payload) => {
                // Refresh all rooms on any change (could optimize to just update state)
                fetchRooms();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [buildingIdInt]);

    const currentFloorSpotsWithStatus = useMemo(() => {
        if (!selectedFloorId) return [];
        return rooms.filter(s => s.floorCode === selectedFloorId);
    }, [rooms, selectedFloorId]);

    const popularSpotForFloor = useMemo(() => {
        if (!currentFloorSpotsWithStatus.length) return null;
        const withReviews = currentFloorSpotsWithStatus.filter((spot) => Number(spot.reviewCount || 0) > 0);
        if (!withReviews.length) return null;

        return [...withReviews].sort((a, b) => {
            const reviewDiff = Number(b.reviewCount || 0) - Number(a.reviewCount || 0);
            if (reviewDiff !== 0) return reviewDiff;
            return Number(b.avgRating || 0) - Number(a.avgRating || 0);
        })[0];
    }, [currentFloorSpotsWithStatus]);


    // Handle Floor Switch
    const handleSwitchFloor = (newId) => {
        if (newId === selectedFloorId) return;
        setSelectedFloorId(newId);
        setSelectedSpot(null); // Reset selection
        // In mobile, this might scroll to top or reset sheet
    };

    // Auto-select first spot on Desktop to avoid blank details panel.
    useEffect(() => {
        if (!isDesktop) return;

        if (currentFloorSpotsWithStatus.length === 0) {
            setSelectedSpot(null);
            return;
        }

        const selectedStillOnFloor = selectedSpot && currentFloorSpotsWithStatus.some((s) => s.id === selectedSpot.id);
        if (!selectedStillOnFloor) {
            const defaultSpot = popularSpotForFloor || currentFloorSpotsWithStatus[0];
            setSelectedSpot(defaultSpot);
        }
    }, [selectedFloorId, isDesktop, currentFloorSpotsWithStatus, selectedSpot, popularSpotForFloor]);


    // Fetch reviews when spot selected
    useEffect(() => {
        if (selectedSpot) {
            fetchReviews(selectedSpot);
        } else {
            setReviews([]);
        }
    }, [selectedSpot?.id]);

    const fetchReviews = async (spot) => {
        if (!supabase) return;

        console.log("Fetching reviews for spot:", spot.roomId);

        // Explicitly select columns to avoid potential RLS or hidden column issues with *
        const { data, error } = await supabase
            .from('reviews')
            .select('id, floor_id, building_id, user_id, rating_outlets, rating_temperature, rating_bathroom, rating_food, text, created_at, room_id')
            .eq('room_id', spot.roomId)
            .order('created_at', { ascending: false });

        if (error) {
            console.error("Error fetching reviews:", error);
            return;
        }

        if (data) {
            console.log("Reviews fetched:", data.length);
            setReviews(data);
        }
    };

    const handlePostReview = (reviewData) => {
        const newReview = { ...reviewData, id: Date.now(), created_at: new Date().toISOString(), user_id: user?.id };
        setReviews([newReview, ...reviews]);

        // Optimistic Update
        if (selectedSpot) {
            selectedSpot.reviewCount = (selectedSpot.reviewCount || 0) + 1;
        }
    };

    // --- WRAPPER FOR CHECK-IN TO HANDLE TIMERS ---
    const handleCheckInWithTimer = async (spotId, durationMs) => {
        const success = await handleCheckIn(spotId);

        if (success && durationMs && durationMs > 0) {
            // Clear previous timers
            if (autoCheckoutTimerRef.current) clearTimeout(autoCheckoutTimerRef.current);

            // Set new timer
            autoCheckoutTimerRef.current = setTimeout(() => {
                // 1. Notification
                if ("Notification" in window && Notification.permission === "granted") {
                    try {
                        const notif = new Notification("Study Session Complete", {
                            body: "You have been automatically checked out.",
                            icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PawIcon.png"
                        });
                        notif.onclick = function () { window.focus(); notif.close(); };
                    } catch (e) {
                        console.error("Notification failed", e);
                    }
                }

                // 2. Toast
                setToastMessage("Time's up! Checking you out now...");
                setTimeout(() => setToastMessage(null), 4000);

                // 3. Checkout
                handleCheckOut(); // Use the existing hook function
            }, durationMs);
        }
        return success;
    };

    const handleCheckOutWrapper = async () => {
        if (autoCheckoutTimerRef.current) clearTimeout(autoCheckoutTimerRef.current);
        return await handleCheckOut();
    };


    return (
        <div style={{ height: '100vh', width: '100%', overflowX: 'hidden', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)' }}>
            {/* Backdrop Fade for the whole page to avoid white flash */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'var(--bg-primary)', zIndex: -1 }}
            />

            {/*
                SHARED ELEMENT HERO TRANSITION
                The expanding card effect.
                We use layoutId matching the SpotCard in SpotsPage.
            */}
            <motion.div
                layoutId={enableSharedLayout ? `spot-card-container-${buildingIdInt}` : undefined}
                transition={shouldReduceMotion ? {} : springTransition}
                style={{
                    flexShrink: 0,
                    backgroundColor: '#0c2340', // Navy Blue to match dev_Halil's new UI banner color
                    borderBottom: '1px solid var(--border-color)',
                    zIndex: 20,
                    overflow: 'hidden',
                    width: '100%'
                }}
            >
                {/* Hero Image Background */}
                <div
                    onClick={() => setIsHeroImageViewerOpen(true)}
                    style={{ position: 'relative', height: '140px', width: '100%', overflow: 'hidden' }}
                >
                    <motion.div
                        layoutId={enableSharedLayout ? `spot-img-${buildingIdInt}` : undefined}
                        transition={springTransition}
                        style={{
                            position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                            backgroundImage: `url(${buildingData.imageUrl})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center'
                        }}
                    >
                        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.3)' }} />
                    </motion.div>

                    {/* Back Button (Fade in) */}
                    <motion.button
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleBackFromBuilding();
                        }}
                        style={{
                            position: 'fixed',
                            top: 'calc(var(--header-height, 60px) + 12px)',
                            left: '16px',
                            background: 'rgba(0,0,0,0.5)', border: 'none',
                            borderRadius: '50%', width: '36px', height: '36px',
                            color: 'white', fontSize: '20px', cursor: 'pointer', zIndex: 120,
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}
                    >
                        ←
                    </motion.button>

                    {/* Header Content (Text and Actions) */}
                    <div style={{ position: 'absolute', bottom: '16px', left: '20px', right: '20px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px' }}>
                        
                        {/* Text Group */}
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                                <motion.h1
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.1, ...springTransition }}
                                    style={{ margin: 0, fontSize: '1.6rem', color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.5)', lineHeight: '1.2' }}
                                >
                                    {buildingData.name}
                                </motion.h1>

                                {isDesktop && (
                                    <motion.button
                                        whileTap={{ scale: 0.9 }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (!isAuthed) {
                                                setShowAuthModal(true);
                                            } else {
                                                toggleFavorite(buildingIdInt);
                                            }
                                        }}
                                        style={{
                                            background: 'none',
                                            border: 'none',
                                            padding: 0,
                                            marginTop: '4px',
                                            cursor: 'pointer',
                                            flexShrink: 0,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))'
                                        }}
                                    >
                                        <AmenityIcon
                                            type="heart"
                                            size={28}
                                            style={{
                                                fill: favorites.includes(buildingIdInt) ? '#ff4081' : 'rgba(0,0,0,0.3)',
                                                stroke: favorites.includes(buildingIdInt) ? '#ff4081' : 'white',
                                                strokeWidth: 2.5
                                            }}
                                        />
                                    </motion.button>
                                )}
                            </div>
                            
                            {/* Standardized Busyness Badge */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.2 }}
                                style={{ 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    gap: '8px',
                                    marginTop: '2px'
                                }}
                            >
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    backgroundColor: 'rgba(0,0,0,0.4)',
                                    padding: '4px 10px',
                                    borderRadius: '12px',
                                    backdropFilter: 'blur(8px)',
                                    border: '1px solid rgba(255,255,255,0.1)'
                                }}>
                                    <div style={{
                                        width: '8px',
                                        height: '8px',
                                        borderRadius: '50%',
                                        backgroundColor: Number(buildingData?.busynessPercentage || 0) >= 80 ? '#ef4444' : 
                                                         Number(buildingData?.busynessPercentage || 0) >= 60 ? '#f59e0b' : 
                                                         Number(buildingData?.busynessPercentage || 0) >= 30 ? '#eab308' : '#22c55e'
                                    }} />
                                    <span style={{ fontSize: '0.85rem', color: 'white', fontWeight: '600' }}>
                                        {Number(buildingData?.busynessPercentage || 0) >= 80 ? 'Very Busy' : 
                                         Number(buildingData?.busynessPercentage || 0) >= 60 ? 'Moderately Busy' : 
                                         Number(buildingData?.busynessPercentage || 0) >= 30 ? 'Somewhat Busy' : 'Not Busy'}
                                    </span>
                                </div>
                            </motion.div>
                        </div>

                        {/* Actions Group */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0, paddingBottom: '2px' }}>
                            {!isDesktop && (
                                <motion.button
                                    whileTap={{ scale: 0.9 }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (!isAuthed) {
                                            setShowAuthModal(true);
                                        } else {
                                            toggleFavorite(buildingIdInt);
                                        }
                                    }}
                                    style={{
                                        background: 'none',
                                        border: 'none',
                                        padding: 0,
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))'
                                    }}
                                >
                                    <AmenityIcon
                                        type="heart"
                                        size={28}
                                        style={{
                                            fill: favorites.includes(buildingIdInt) ? '#ff4081' : 'rgba(0,0,0,0.3)',
                                            stroke: favorites.includes(buildingIdInt) ? '#ff4081' : 'white',
                                            strokeWidth: 2.5
                                        }}
                                    />
                                </motion.button>
                            )}
                            
                            {/* Check-In Button */}
                            <motion.button
                                whileTap={{ scale: 0.95 }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsCheckInModalOpen(true);
                                }}
                                style={{
                                    padding: '8px 16px',
                                    borderRadius: '20px',
                                    border: 'none',
                                    backgroundColor: isCheckedIntoCurrentBuilding ? '#ef4444' : '#22c55e',
                                    color: 'white',
                                    fontWeight: 'bold',
                                    fontSize: '0.9rem',
                                    cursor: 'pointer',
                                    boxShadow: isCheckedIntoCurrentBuilding
                                      ? '0 4px 12px rgba(239, 68, 68, 0.3)'
                                      : '0 2px 8px rgba(34, 197, 94, 0.25)',
                                    whiteSpace: 'nowrap'
                                }}
                            >
                                {isCheckedIntoCurrentBuilding ? 'Check Out' : 'Check In'}
                            </motion.button>
                        </div>
                    </div>
                </div>

                {/* Floor Selector (Fade in) */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <FloorSelector
                        floors={floors}
                        selectedFloorId={selectedFloorId}
                        onSelect={handleSwitchFloor}
                    />
                </motion.div>
            </motion.div >

            {/* Main Content Area - Fade in slightly delayed to let expasion finish */}
            < motion.div
                initial={{ opacity: 0 }
                }
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.2 }}
                style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative', width: '100%' }}
            >

                {/* Left Panel (Desktop) / Full List (Mobile - hidden behind sheet? No, standard view) */}
                {
                    isDesktop ? (
                        <div style={{ width: '400px', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', zIndex: 10 }}>
                            <SpotBrowser
                                spots={currentFloorSpotsWithStatus}
                                selectedSpot={selectedSpot}
                                onSelectSpot={setSelectedSpot}
                                showFavorite={false}
                            />
                        </div>
                    ) : (
                        /* Mobile View: 
                           Apple Maps Reference: Bottom sheet handles list. Background is Map.
                           Here we don't have a map background yet (it's a list view app mostly).
                           So we stack: List takes full space, Detail opens as Sheet over it.
                        */
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <SpotBrowser
                                spots={currentFloorSpotsWithStatus}
                                selectedSpot={selectedSpot}
                                onSelectSpot={setSelectedSpot}
                                showFavorite={false}
                            />
                        </div>
                    )
                }

                {/* Right Panel (Desktop) / Bottom Sheet (Mobile) */}
                <AnimatePresence>
                    {(isDesktop || selectedSpot) && (
                        <motion.div
                            key={isDesktop ? 'desktop-panel' : 'mobile-sheet'}
                            initial={isDesktop ? { opacity: 0 } : { y: '100%' }}
                            animate={isDesktop ? { opacity: 1 } : { y: 0 }}
                            exit={isDesktop ? { opacity: 0 } : { y: '100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            style={isDesktop ? {
                                flex: 1,
                                height: '100%',
                                overflow: 'hidden',
                                position: 'relative',
                                display: 'flex',
                                flexDirection: 'column'
                            } : {
                                position: 'absolute',
                                // Let's simplify: Full screen cover for mobile detail for now, or nice card stack
                                top: 0, left: 0, right: 0, bottom: 0,
                                zIndex: 50,
                                backgroundColor: 'var(--bg-primary)',
                                display: 'flex',
                                flexDirection: 'column',
                                overflow: 'hidden'
                            }}
                        >
                            {/* Mobile Back Button (Detail -> List) */}
                            {!isDesktop && (
                                <button
                                    onClick={() => setSelectedSpot(null)}
                                    style={{
                                        position: 'absolute', top: '16px', left: '16px', zIndex: 60,
                                        backgroundColor: 'rgba(0,0,0,0.5)', color: 'white',
                                        border: 'none', borderRadius: '50%', width: '36px', height: '36px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                                    }}
                                >
                                    ✕
                                </button>
                            )}

                            {selectedSpot ? (
                                <SpotDetailsSheet
                                    spot={selectedSpot}
                                    reviews={reviews}
                                    user={user}
                                    onPostReview={handlePostReview}
                                    onCheckIn={() => setIsCheckInModalOpen(true)}
                                    isCheckedIn={Number(activeCheckIn?.location_id) === Number(selectedSpot?.buildingId)} // Simplify logic
                                    isPopular={!!popularSpotForFloor && selectedSpot?.id === popularSpotForFloor.id}
                                />
                            ) : (
                                /* Desktop Empty State */
                                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', padding: '24px' }}>
                                    <div style={{ textAlign: 'center', maxWidth: '360px' }}>
                                        <div style={{
                                            width: '52px',
                                            height: '52px',
                                            margin: '0 auto 16px',
                                            borderRadius: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            background: 'rgba(12, 35, 64, 0.08)',
                                            border: '1px solid rgba(12, 35, 64, 0.16)',
                                            color: '#0c2340'
                                        }}>
                                            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                                <path d="M3 21h18" />
                                                <path d="M5 21V7l7-4 7 4v14" />
                                                <path d="M9 21v-5h6v5" />
                                                <path d="M9 10h.01" />
                                                <path d="M15 10h.01" />
                                                <path d="M9 13h.01" />
                                                <path d="M15 13h.01" />
                                            </svg>
                                        </div>
                                        {currentFloorSpotsWithStatus.length === 0 ? (
                                            <>
                                                <p style={{ margin: '0 0 6px 0', fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                                    No spots added for {floors.find((f) => f.id === selectedFloorId)?.label || 'this floor'} yet
                                                </p>
                                                <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5 }}>
                                                    Try another floor or{' '}
                                                    <button
                                                        type="button"
                                                        onClick={goToRecommendSpot}
                                                        style={{
                                                            font: 'inherit',
                                                            fontWeight: 700,
                                                            fontSize: '0.88rem',
                                                            lineHeight: 'inherit',
                                                            color: '#16a34a',
                                                            background: 'rgba(22, 163, 74, 0.12)',
                                                            border: '1px solid rgba(22, 163, 74, 0.4)',
                                                            borderRadius: '999px',
                                                            padding: '1px 9px 2px',
                                                            margin: '0 2px',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        recommend
                                                    </button>{' '}
                                                    a new spot to help other students discover it.
                                                </p>
                                            </>
                                        ) : (
                                            <p style={{ margin: 0 }}>Select a spot to view details</p>
                                        )}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>

            </motion.div >

            {/* Notification Toast */}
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

            {/* Check-In Modal */}
            < SpotActionModal
                isOpen={isCheckInModalOpen}
                onClose={() => setIsCheckInModalOpen(false)}
                location={{
                    id: buildingIdInt,
                    name: buildingData?.name || 'This Building',
                    coords: buildingData?.coords, // Pass coords to avoid lookup failure
                    busynessLevel: buildingData?.busynessPercentage
                }}
                // Always check into the building since we moved the button to the header
                onCheckIn={async (id, duration) => await handleCheckInWithTimer(buildingIdInt, duration)}
                onCheckOut={handleCheckOutWrapper}
                currentCheckIn={isCheckedIntoCurrentBuilding ? activeCheckIn : null}
                // PASS LIVE LOCATION TO FIX DOUBLE TAP
                userLocation={userLocation && { lat: userLocation.latitude, lng: userLocation.longitude }}
                themeContext="page"
            />
            {/* Auth Modal */}
            < AuthRequiredModal
                isOpen={showAuthModal}
                onClose={() => setShowAuthModal(false)}
                message="Sign in to favorite spots."
            />
            <ImageViewer
                images={buildingData?.imageUrl ? [buildingData.imageUrl] : []}
                initialIndex={0}
                isOpen={isHeroImageViewerOpen}
                onClose={() => setIsHeroImageViewerOpen(false)}
                allowZoom={false}
            />
        </div >
    );
}
