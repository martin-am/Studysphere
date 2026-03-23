// src/FloorDetailPage.jsx
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { getCurrentUser } from '../services/authService';
import floorImage from '../assets/default.png'; // Fallback
import SpotActionModal from '../features/spots/components/SpotActionModal';
import { useUserCheckIn } from '../features/maps/hooks/useUserCheckIn';
import { getUserLocation } from '../features/maps/utils/geofencing';
// import { floorSpots as allFloorSpots } from './floorSpotsData'; // Removed

import SpotCarousel from '../features/spots/components/SpotCarousel';
import SpotDetailsSheet from '../features/spots/components/SpotDetailsSheet';
import SpotBrowser from '../features/spots/components/SpotBrowser';
import { useSpots } from '../features/spots/context/SpotsContext';

export default function FloorDetailPage() {
    const { spotId, floorId } = useParams();
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [selectedSpot, setSelectedSpot] = useState(null);
    const [isLoadingDetails, setIsLoadingDetails] = useState(false); // Skeleton trigger
    const { spots } = useSpots();

    // Layout State
    const [isDesktop, setIsDesktop] = useState(window.innerWidth > 768);

    useEffect(() => {
        const handleResize = () => setIsDesktop(window.innerWidth > 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Check-in logic
    const { activeCheckIn, handleCheckIn, handleCheckOut } = useUserCheckIn();
    const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);

    // Timers for Auto-Checkout
    const autoCheckoutTimerRef = useRef(null);
    const [toastMessage, setToastMessage] = useState(null);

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
                            // Optional icon image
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
                handleCheckOut();
            }, durationMs);
        }
        return success;
    };

    const handleCheckOutWrapper = async () => {
        if (autoCheckoutTimerRef.current) clearTimeout(autoCheckoutTimerRef.current);
        return await handleCheckOut();
    };

    // Parse Floor/Building
    let rawFloorNumber = "1";
    try {
        if (floorId && floorId.includes('_')) {
            rawFloorNumber = floorId.split('_').pop().replace('Floor', '');
        } else if (floorId) {
            rawFloorNumber = floorId.replace('Floor', '').replace(/\D/g, '');
        }
    } catch (e) {
        console.error("Error parsing floorId", e);
    }
    const buildingId = parseInt(spotId) || 0;
    const buildingData = spots.find(s => s.id === buildingId);

    // State for spots
    const [displaySpots, setDisplaySpots] = useState([]);

    // Initial Loading & Fetching
    useEffect(() => {
        getCurrentUser().then(setUser);
        getUserLocation().catch(console.error);

        const fetchRooms = async () => {
            if (!spotId) return;

            // Query Supabase for rooms on this floor
            const { data, error } = await supabase
                .from('rooms')
                .select('*')
                .eq('spot_id', buildingId)
                .eq('floor_code', rawFloorNumber);

            if (error) {
                console.error("Error fetching rooms:", error);
            } else if (data && data.length > 0) {
                // Map DB columns to component expected shape
                const mappedSpots = data.map(r => ({
                    id: r.room_id,
                    name: r.name,
                    imageUrl: r.image_url || floorImage,
                    tags: r.tags || ["Study Room"],
                    amenities: r.amenities || [],
                    avgRating: r.avg_rating || 0,
                    reviewCount: r.review_count || 0,
                    description: r.description || "No description available.",
                    floorId: floorId,
                    buildingId: r.spot_id,
                    isOfficial: r.is_official || false,
                    status: r.current_status // Keep this for display if needed
                }));
                setDisplaySpots(mappedSpots);
                if (!selectedSpot && mappedSpots.length > 0) {
                    setSelectedSpot(mappedSpots[0]);
                }
            } else {
                // Fallback if no rooms in DB yet
                const fallback = [{
                    id: `general-${floorId}`,
                    name: `General Floor ${rawFloorNumber}`,
                    imageUrl: floorImage,
                    tags: ["General Area"],
                    amenities: ["wifi", "outlets"],
                    avgRating: 4.0,
                    reviewCount: 0,
                    description: "General seating area for this floor.",
                    floorId: floorId,
                    buildingId: buildingId
                }];
                setDisplaySpots(fallback);
                if (!selectedSpot) setSelectedSpot(fallback[0]);
            }
        };

        fetchRooms();
    }, [floorId, spotId, rawFloorNumber, buildingId]); // Re-run when floor changes

    // Simulated Loading
    useEffect(() => {
        setIsLoadingDetails(true);
        const timer = setTimeout(() => {
            fetchReviews().then(() => setIsLoadingDetails(false));
        }, 300);
        return () => clearTimeout(timer);
    }, [selectedSpot?.id]);

    const fetchReviews = async () => {
        if (!supabase) return;

        const { data } = await supabase
            .from('reviews')
            .select('*')
            .eq('floor_id', floorId)
            .order('created_at', { ascending: false });

        if (data) setReviews(data);
    };

    // Strict Filtering
    const spotReviews = reviews.filter(r => r.text.includes(`[SpotID: ${selectedSpot?.id}]`));

    const handlePostReview = (reviewData) => {
        // Optimistic update
        const newReview = {
            ...reviewData,
            id: Date.now(),
            created_at: new Date().toISOString(),
            user_id: user?.id
        };
        // Update local review list
        setReviews([newReview, ...reviews]);

        // Optimistic update of Spot Stats (Rating/Count)
        if (selectedSpot) {
            selectedSpot.reviewCount = (selectedSpot.reviewCount || 0) + 1;
            // Recalculate average (simplified)
            // In a real app, backend returns this. Here we just bump it slightly to show change.
            selectedSpot.avgRating = 4.9; // Optimistic bump
        }
    };

    if (!displaySpots) return <div>Loading...</div>;

    // Responsive Styles
    const containerStyle = {
        height: '100vh',
        display: 'flex',
        flexDirection: isDesktop ? 'row' : 'column',
        backgroundColor: 'var(--bg-primary)',
        overflow: 'hidden'
    };

    // On Desktop: SpotBrowser takes the full side panel (no padding wrapper needed inside the component itself)
    // On Mobile: It's just a top bar
    const sidePanelStyle = isDesktop ? {
        width: '400px',
        borderRight: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 10,
        backgroundColor: 'var(--bg-primary)',
        overflow: 'hidden' // Browser handles its own scroll
    } : {
        flexShrink: 0,
        backgroundColor: 'var(--bg-primary)',
        zIndex: 10,
        borderBottom: '1px solid var(--border-color)'
    };

    const mainContentStyle = {
        flex: 1,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
    };

    return (
        <div style={containerStyle}>

            {/* Left Panel (Desktop) / Top Bar (Mobile) */}
            <div style={sidePanelStyle}>

                {/* Back Button Header (Only needed if NOT in SpotBrowser, or integrated?)
                    SpotBrowser has its own header? No, SpotBrowser starts with Search.
                    We need the "Back" button + "Floor X" title context somewhere.

                    On Desktop: Let's put Back/Title ABOVE SpotBrowser or INSIDE it?
                    The user said "Add a Search bar at the top".
                    Let's keep the Back/Title header fixed at the very top of the Side Panel.
                */}
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <button
                            onClick={() => navigate(-1)}
                            style={{
                                background: 'none',
                                border: 'none',
                                fontSize: '24px',
                                cursor: 'pointer',
                                color: 'var(--text-primary)',
                                padding: 0,
                                display: 'flex', alignItems: 'center'
                            }}
                        >
                            ←
                        </button>
                        <h1 style={{ fontSize: '1.4rem', margin: 0, color: 'var(--text-primary)', fontWeight: '700' }}>
                            Floor {rawFloorNumber}
                        </h1>
                    </div>
                </div>

                {isDesktop ? (
                    /* Spot Browser (Scrollable List with Filters) */
                    <SpotBrowser
                        spots={displaySpots}
                        selectedSpot={selectedSpot}
                        onSelectSpot={setSelectedSpot}
                    />
                ) : (
                    /* Spot Carousel (Horizontal Scroll for Mobile) */
                    <div style={{ padding: '16px 0' }}>
                        <SpotCarousel
                            spots={displaySpots}
                            selectedSpot={selectedSpot}
                            onSelectSpot={setSelectedSpot}
                        />
                    </div>
                )}
            </div>

            {/* Details Panel - "Main Content" on Desktop (Right side), Bottom Sheet on Mobile */}
            <div style={mainContentStyle}>
                <SpotDetailsSheet
                    spot={selectedSpot}
                    reviews={spotReviews}
                    user={user}
                    onPostReview={handlePostReview}
                    onCheckIn={() => setIsCheckInModalOpen(true)}
                    isCheckedIn={activeCheckIn && activeCheckIn.location_id === buildingId}
                    isLoading={isLoadingDetails}
                />
            </div>

            {/* Check-In Modal */}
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

            <SpotActionModal
                isOpen={isCheckInModalOpen}
                onClose={() => setIsCheckInModalOpen(false)}
                location={{ 
                    id: buildingId, 
                    name: selectedSpot?.name || 'This Spot',
                    busynessLevel: buildingData?.busynessPercentage
                }}
                onCheckIn={async (id, duration) => await handleCheckInWithTimer(buildingId, duration)}
                onCheckOut={handleCheckOutWrapper}
                activeCheckIn={activeCheckIn}
                themeContext="page"
            />
        </div>
    );
}
