// src/BuildingExplorerPage.jsx
import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { supabase } from './supabaseClient';
import { getCurrentUser } from './services/authService';
import { useUserCheckIn } from './hooks/useUserCheckIn';
import { floorSpots as allSpotsData } from './floorSpotsData';
import { studySpots } from './studySpotsData'; // Import building data

import FloorSelector from './components/FloorSelector';
import SpotBrowser from './components/SpotBrowser';
import SpotDetailsSheet from './components/SpotDetailsSheet';
import SpotActionModal from './SpotActionModal';
import SpotCarousel from './components/SpotCarousel'; // Fallback / Mobile specific
import { useFavorites } from './hooks/useFavorites';
import AmenityIcon from './components/AmenityIcon';

export default function BuildingExplorerPage() {
    const { buildingId } = useParams();
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [selectedFloorId, setSelectedFloorId] = useState(null);
    const [selectedSpot, setSelectedSpot] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [roomStatuses, setRoomStatuses] = useState({});


    // Animation Physics
    const shouldReduceMotion = useReducedMotion();
    const springTransition = { type: 'spring', stiffness: 350, damping: 30 };

    // UI State
    const [isDesktop, setIsDesktop] = useState(window.innerWidth > 768);
    const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);

    // Check-in Hook
    // Check-in Hook
    const { activeCheckIn, handleCheckIn, handleCheckOut } = useUserCheckIn();

    // Favorites Hook
    const { favorites, toggleFavorite, isAuthed } = useFavorites();


    // Data Parsing
    const buildingIdInt = parseInt(buildingId) || 1; // Default to 1 (Homer Babbidge)
    const buildingData = studySpots.find(b => b.id === buildingIdInt) || studySpots[0];

    // Analyze available floors from data (or hardcode for this demo)
    // TODO: In real app, fetch building metadata
    const floors = [
        { id: '1', label: 'Floor 1', dbFloorId: 'Floor_1' },
        { id: '2', label: 'Floor 2', dbFloorId: 'Floor_2' },
        { id: '3', label: 'Floor 3', dbFloorId: 'Floor_3' },
        { id: '4', label: 'Floor 4', dbFloorId: 'Floor_4' }
    ];

    // Set default floor on mount
    useEffect(() => {
        if (!selectedFloorId) {
            setSelectedFloorId(floors[0].id);
        }
    }, []);

    // Layout Responsive Listener
    useEffect(() => {
        const handleResize = () => setIsDesktop(window.innerWidth > 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        getCurrentUser().then(setUser);
    }, []);

    // NEW: Fetch and subscribe to room statuses
    useEffect(() => {
        const fetchRoomStatuses = async () => {
            const { data, error } = await supabase
                .from('rooms')
                .select('room_id, name, current_status, floor_code')
                .eq('spot_id', buildingIdInt);

            if (data) {
                const statusMap = {};
                data.forEach(r => {
                    statusMap[r.name] = {
                        status: r.current_status,
                        id: r.room_id,
                        floor_code: r.floor_code
                    };
                });
                setRoomStatuses(statusMap);
            }
        };
        fetchRoomStatuses();

        // Real-time subscription for room updates
        const channel = supabase
            .channel(`rooms-status-${buildingIdInt}`)
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'rooms',
                filter: `spot_id=eq.${buildingIdInt}`
            }, (payload) => {
                setRoomStatuses(prev => ({
                    ...prev,
                    [payload.new.name]: {
                        status: payload.new.current_status,
                        id: payload.new.room_id,
                        floor_code: payload.new.floor_code
                    }
                }));
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [buildingIdInt]);

    const currentFloorSpotsWithStatus = useMemo(() => {
        if (!selectedFloorId) return [];
        const floorSpots = allSpotsData.filter(s => s.buildingId === buildingIdInt && s.floorCode === selectedFloorId);

        // Track covered room names to avoid duplicates
        const coveredRoomNames = new Set(floorSpots.map(s => s.name));

        const combinedSpots = floorSpots.map(s => ({
            ...s,
            currentStatus: roomStatuses[s.name]?.status || 'Unknown',
            roomId: roomStatuses[s.name]?.id || null
        }));

        // Add dynamic rooms from DB that aren't in static data
        Object.entries(roomStatuses).forEach(([name, data]) => {
            if (!coveredRoomNames.has(name) && data.floor_code === selectedFloorId) {
                combinedSpots.push({
                    id: `dynamic_${data.id}`,
                    name: name,
                    buildingId: buildingIdInt,
                    floorCode: selectedFloorId,
                    currentStatus: data.status,
                    roomId: data.id,
                    isDynamic: true,
                    // Minimal fallback data for UI
                    description: "Community reported spot",
                    imageUrl: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800",
                    tags: ["Community Reported"],
                    amenities: [],
                    avgRating: 0,
                    reviewCount: 0
                });
            }
        });

        return combinedSpots;
    }, [buildingIdInt, selectedFloorId, roomStatuses]);

    // Handle Floor Switch
    const handleSwitchFloor = (newId) => {
        if (newId === selectedFloorId) return;
        setSelectedFloorId(newId);
        setSelectedSpot(null); // Reset selection
        // In mobile, this might scroll to top or reset sheet
    };

    // Auto-select first spot on Desktop when floor changes (optional, mimics some desktop maps)
    // But user request said: "selected spot resets (top rated / first item)"
    useEffect(() => {
        if (isDesktop && currentFloorSpotsWithStatus.length > 0 && !selectedSpot) {
            // setSelectedSpot(currentFloorSpotsWithStatus[0]); // Optional: auto-select
        }
    }, [selectedFloorId, isDesktop, currentFloorSpotsWithStatus]);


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
        const { data } = await supabase
            .from('reviews')
            //.eq('spot_id', spot.id) // Future: use real column
            .select('*')
            .order('created_at', { ascending: false });

        if (data) {
            // Client-side strict filter until DB updated
            const filtered = data.filter(r => r.text.includes(`[SpotID: ${spot.id}]`));
            setReviews(filtered);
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

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)' }}>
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
                transition={shouldReduceMotion ? {} : springTransition}
                style={{
                    flexShrink: 0,
                    backgroundColor: 'var(--bg-secondary)',
                    borderBottom: '1px solid var(--border-color)',
                    zIndex: 20,
                    overflow: 'hidden'
                }}
            >
                {/* Hero Image Background */}
                <div style={{ position: 'relative', height: '140px', width: '100%', overflow: 'hidden' }}>
                    <motion.div
                        layoutId={shouldReduceMotion ? undefined : `image-${buildingIdInt}`}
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
                        onClick={() => navigate(-1)}
                        style={{
                            position: 'absolute', top: '16px', left: '16px',
                            background: 'rgba(0,0,0,0.5)', border: 'none',
                            borderRadius: '50%', width: '36px', height: '36px',
                            color: 'white', fontSize: '20px', cursor: 'pointer', zIndex: 10,
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}
                    >
                        ←
                    </motion.button>

                    {/* Title (Morphing) */}
                    <div style={{ position: 'absolute', bottom: '16px', left: '20px', right: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <motion.h1
                                layoutId={shouldReduceMotion ? undefined : `title-${buildingIdInt}`}
                                transition={springTransition}
                                style={{ margin: 0, fontSize: '1.6rem', color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}
                            >
                                {buildingData.name}
                            </motion.h1>
                            {isAuthed && (
                                <motion.button
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => toggleFavorite(buildingIdInt)}
                                    style={{
                                        background: 'none',
                                        border: 'none',
                                        padding: 0,
                                        cursor: 'pointer',
                                        color: favorites.includes(buildingIdInt) ? '#ff4081' : 'rgba(255,255,255,0.7)',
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
                                            fill: favorites.includes(buildingIdInt) ? '#ff4081' : 'none',
                                            stroke: favorites.includes(buildingIdInt) ? '#ff4081' : 'white',
                                            strokeWidth: 2.5
                                        }}
                                    />
                                </motion.button>
                            )}
                        </div>
                        <motion.span
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
                            style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.9)' }}
                        >
                            {/* Metadata */}
                            Open until 2:00 AM • {buildingData.averageBusyness > 70 ? 'Very Busy' : 'Quiet'}
                        </motion.span>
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
            </motion.div>

            {/* Main Content Area - Fade in slightly delayed to let expasion finish */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.2 }}
                style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}
            >

                {/* Left Panel (Desktop) / Full List (Mobile - hidden behind sheet? No, standard view) */}
                {isDesktop ? (
                    <div style={{ width: '400px', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', zIndex: 10 }}>
                        <SpotBrowser
                            spots={currentFloorSpotsWithStatus}
                            selectedSpot={selectedSpot}
                            onSelectSpot={setSelectedSpot}
                        />
                    </div>
                ) : (
                    /* Mobile View: 
                       Apple Maps Reference: Bottom sheet handles list. Background is Map.
                       Here we don't have a map background yet (it's a list view app mostly).
                       So we stack: List takes full space, Detail opens as Sheet over it.
                    */
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <SpotBrowser
                            spots={currentFloorSpotsWithStatus}
                            selectedSpot={selectedSpot}
                            onSelectSpot={setSelectedSpot}
                        />
                    </div>
                )}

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
                                position: 'relative'
                            } : {
                                position: 'absolute',
                                // Let's simplify: Full screen cover for mobile detail for now, or nice card stack
                                top: 0, left: 0, right: 0, bottom: 0,
                                zIndex: 50,
                                backgroundColor: 'var(--bg-primary)'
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
                                    isCheckedIn={activeCheckIn && activeCheckIn.location_id === selectedSpot.buildingId} // Simplify logic
                                />
                            ) : (
                                /* Desktop Empty State */
                                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                                    <div style={{ textAlign: 'center' }}>
                                        <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📍</div>
                                        <p>Select a spot to view details</p>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>

            </motion.div>

            {/* Check-In Modal */}
            <SpotActionModal
                isOpen={isCheckInModalOpen}
                onClose={() => setIsCheckInModalOpen(false)}
                location={{ id: selectedSpot?.buildingId || 1, name: selectedSpot?.name || 'This Spot' }}
                onCheckIn={async () => await handleCheckIn(selectedSpot?.buildingId || 1)}
                onCheckOut={handleCheckOut}
                activeCheckIn={activeCheckIn}
            />
        </div>
    );
}
