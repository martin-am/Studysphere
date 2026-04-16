// src/components/SpotDetailsSheet.jsx
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AmenityIcon from '../../../features/spots/components/AmenityIcon';
import ReviewForm from '../../../features/spots/components/ReviewForm';
import { getHeroImage } from '../../../features/spots/components/SpotHero';
import { supabase } from '../../../supabaseClient';
import ImageViewer from '../../../components/ImageViewer';

export default function SpotDetailsSheet({ spot, reviews, user, onPostReview, onCheckIn, isCheckedIn, isLoading = false, isPopular = false }) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
    const [statusHistory, setStatusHistory] = useState([]);
    const [sortBy, setSortBy] = useState('newest'); // 'newest', 'rating_high', 'rating_low'
    const containerRef = useRef(null);
    const reviewFormRef = useRef(null);
    const heroImage = getHeroImage(spot);
    const reviewCount = Number(spot?.reviewCount || 0);
    const avgRatingNum = Number(spot?.avgRating || 0);
    const hasReviews = reviewCount > 0 && Number.isFinite(avgRatingNum) && avgRatingNum > 0;
    const statusLabel = spot?.currentStatus === 'Free' ? 'Available' : spot?.currentStatus;

    // Auto-scroll removed to prevent mobile iOS scroll-lock bugs

    // Reset state when spot changes
    useEffect(() => {
        setIsFormOpen(false);
        if (containerRef.current) {
            containerRef.current.scrollTop = 0;
        }

        // Fetch status history
        const fetchStatusHistory = async () => {
            if (spot?.roomId) {
                const { data, error } = await supabase
                    .from('feed_posts')
                    .select('*')
                    .eq('room_id', spot.roomId)
                    .order('created_at', { ascending: false })
                    .limit(5);

                if (data) setStatusHistory(data);
            } else {
                setStatusHistory([]);
            }
        };
        fetchStatusHistory();
    }, [spot?.id, spot?.roomId]);

    // Safe Date Formatter
    const formatDate = (dateString) => {
        try {
            if (!dateString) return 'Recent';
            return new Date(dateString).toLocaleDateString();
        } catch (e) {
            return 'Recent';
        }
    };

    // Skeleton UI Helper
    if (isLoading || !spot) {
        return (
            <div
                style={{
                    flex: 1,
                    backgroundColor: 'var(--bg-primary)',
                    borderTopLeftRadius: '24px',
                    borderTopRightRadius: '24px',
                    padding: '20px',
                    boxShadow: '0 -4px 20px rgba(0,0,0,0.1)',
                }}
            >
                <div className="skeleton-hero" style={{ height: '180px', backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', marginBottom: '20px', animation: 'pulse 1.5s infinite' }} />
                <div style={{ height: '24px', width: '60%', backgroundColor: 'var(--bg-secondary)', marginBottom: '10px', borderRadius: '4px' }} />
                <div style={{ height: '16px', width: '40%', backgroundColor: 'var(--bg-secondary)', marginBottom: '30px', borderRadius: '4px' }} />
                <div style={{ display: 'flex', gap: '10px' }}>
                    <div style={{ height: '40px', flex: 1, backgroundColor: 'var(--bg-secondary)', borderRadius: '12px' }} />
                    <div style={{ height: '40px', flex: 1, backgroundColor: 'var(--bg-secondary)', borderRadius: '12px' }} />
                </div>
            </div>
        );
    }

    return (
        <>
        <div
            ref={containerRef}
            className="sheet-container"
            style={{
                flex: 1,
                backgroundColor: 'var(--bg-primary)',
                borderTopLeftRadius: '24px',
                borderTopRightRadius: '24px',
                boxShadow: '0 -4px 20px rgba(0,0,0,0.1)',
                overflowY: 'auto',
                scrollBehavior: 'smooth',
                position: 'relative',
                zIndex: 2
            }}
        >
            <div
                onClick={() => setIsImageViewerOpen(true)}
                style={{ position: 'relative', height: '180px', overflow: 'hidden', backgroundColor: '#0c2340' }}
            >
                {isPopular && (
                    <span
                        style={{
                            position: 'absolute',
                            top: '12px',
                            left: '12px',
                            zIndex: 4,
                            backgroundColor: '#0c2340',
                            color: '#ffffff',
                            fontSize: '0.7rem',
                            fontWeight: '800',
                            padding: '3px 9px',
                            borderRadius: '12px',
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                            border: '1px solid rgba(255,255,255,0.28)',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
                        }}
                    >
                        Popular
                    </span>
                )}

                <AnimatePresence mode='popLayout'>
                    <motion.img
                        key={spot.id}
                        src={heroImage}
                        alt={spot.name || 'Spot Image'}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4 }}
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                        }}
                        onError={(e) => { e.target.style.display = 'none'; }}
                    />
                </AnimatePresence>

                <div style={{
                    position: 'absolute',
                    bottom: 0, left: 0, right: 0,
                    background: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
                    padding: '20px',
                    paddingTop: '60px',
                    color: 'white',
                    zIndex: 2
                }}>
                    <motion.div
                        key={`text-${spot.id}`}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.1, duration: 0.3 }}
                    >
                        <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: '800', lineHeight: 1.2 }}>
                            {spot.name}
                        </h2>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                            {spot.currentStatus && spot.currentStatus !== 'Unknown' && (
                                <span style={{
                                    backgroundColor: spot.currentStatus === 'Free' ? '#4caf50' : spot.currentStatus === 'Busy' ? '#f44336' : '#ff9800',
                                    color: 'white',
                                    fontSize: '0.7rem',
                                    padding: '2px 8px',
                                    borderRadius: '12px',
                                    fontWeight: '800',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px'
                                }}>
                                    {statusLabel}
                                </span>
                            )}
                            {/* Official Checkmark Removed */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: 0.9, fontSize: '0.9rem', color: 'white', lineHeight: 1 }}>
                                <span style={{ color: '#fbbf24', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', lineHeight: 1 }}>
                                    {hasReviews ? `★ ${avgRatingNum.toFixed(1)}` : 'No reviews yet'}
                                </span>
                                <span style={{ opacity: 0.6, display: 'inline-flex', alignItems: 'center', lineHeight: 1 }}>•</span>
                                <span style={{ opacity: 0.8, fontWeight: 'bold', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', lineHeight: 1 }}>
                                    {reviewCount > 0 ? `${reviewCount} review${reviewCount === 1 ? '' : 's'}` : 'Be the first to review'}
                                </span>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Content Section */}
            <div style={{ padding: '20px' }}>

                {/* Action Bar */}
                <div style={{ marginBottom: '24px' }}>
                    <button
                        type="button"
                        onClick={() => setIsFormOpen((prev) => !prev)}
                        style={{
                            width: '100%',
                            padding: '12px',
                            borderRadius: '12px',
                            border: isFormOpen ? '1px solid #0c2340' : '1px solid var(--border-color)',
                            backgroundColor: isFormOpen ? '#0c2340' : 'var(--bg-secondary)',
                            color: isFormOpen ? '#ffffff' : 'var(--text-primary)',
                            fontWeight: '600',
                            fontSize: '0.95rem',
                            cursor: 'pointer',
                            boxShadow: isFormOpen ? '0 2px 8px rgba(12, 35, 64, 0.24)' : 'none',
                            transition: 'all 0.2s ease',
                        }}
                    >
                        {isFormOpen ? 'Hide Review Form' : 'Write Review'}
                    </button>
                </div>

                {/* Description & Amenities */}
                <div style={{ marginBottom: '24px' }}>
                    {spot.description && (
                        <p style={{ color: 'var(--text-primary)', lineHeight: '1.5', fontSize: '0.95rem', margin: '0 0 16px 0' }}>
                            {spot.description}
                        </p>
                    )}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {spot.tags && spot.tags.map(tag => (
                            <span key={tag} style={{
                                fontSize: '0.8rem',
                                padding: '4px 10px',
                                backgroundColor: 'var(--bg-secondary)',
                                color: 'var(--text-secondary)',
                                borderRadius: '20px',
                                border: '1px solid var(--border-color)',
                                fontWeight: '400',
                                lineHeight: 1.25
                            }}>
                                #{tag}
                            </span>
                        ))}
                        {spot.amenities && spot.amenities.map(key => (
                            <span key={key} style={{
                                display: 'flex', alignItems: 'center', gap: '4px',
                                fontSize: '0.8rem', padding: '4px 10px',
                                backgroundColor: 'var(--bg-secondary)',
                                color: 'var(--text-secondary)',
                                borderRadius: '20px',
                                border: '1px solid var(--border-color)'
                            }}>
                                <AmenityIcon type={key} size={14} />
                                {key.replace && key.replace('_', ' ')}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Status History Section */}
                {statusHistory.length > 0 && (
                    <div style={{ marginBottom: '24px' }}>
                        <h3 style={{ margin: '0 0 12px 0', fontSize: '1.1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '1.2rem' }}>🕒</span> Recent Activity
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {statusHistory.map(post => (
                                <div key={post.id} style={{
                                    padding: '10px 12px',
                                    backgroundColor: 'rgba(0,0,0,0.02)',
                                    borderRadius: '8px',
                                    borderLeft: '3px solid rgba(22, 163, 74, 0.55)',
                                    fontSize: '0.85rem'
                                }}>
                                    <div style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>
                                        {post.text.split('\n')[0]}
                                    </div>
                                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                                        {new Date(post.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(post.created_at).toLocaleDateString()}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Divider */}
                <hr style={{ border: 'none', height: '1px', backgroundColor: 'var(--border-color)', margin: '24px 0' }} />

                {/* Collapsible Review Form */}
                <AnimatePresence>
                    {isFormOpen && (
                        <motion.div
                            ref={reviewFormRef}
                            initial={{ height: 0, opacity: 0, marginBottom: 0 }}
                            animate={{ height: 'auto', opacity: 1, marginBottom: 24 }}
                            exit={{ height: 0, opacity: 0, marginBottom: 0 }}
                            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                            style={{ overflow: 'hidden' }}
                        >
                            <ReviewForm
                                floorId={spot.floorId || spot.floorCode}
                                buildingId={spot.buildingId || 0}
                                spotId={spot.roomId} // Pass the DB room_id for foreign key constraints
                                user={user}
                                onCancel={() => setIsFormOpen(false)}
                                onReviewSubmitted={(data) => {
                                    if (onPostReview) onPostReview(data);
                                    setIsFormOpen(false);
                                }}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Reviews List — hidden when form is open */}
                <AnimatePresence mode="wait">
                    {!isFormOpen && (
                        <motion.div
                            key="reviews-list"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                        >
                            {/* Divider */}
                            <hr style={{ border: 'none', height: '1px', backgroundColor: 'var(--border-color)', margin: '0 0 24px 0' }} />

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-primary)' }}>
                                    Reviews ({reviews ? reviews.length : 0})
                                </h3>
                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    style={{
                                        padding: '4px 8px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        backgroundColor: 'var(--bg-secondary)',
                                        color: 'var(--text-primary)',
                                        fontSize: '0.85rem'
                                    }}
                                >
                                    <option value="newest">Newest</option>
                                    <option value="rating_high">Highest Rated</option>
                                    <option value="rating_low">Lowest Rated</option>
                                </select>
                            </div>

                            {!reviews || reviews.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-secondary)' }}>
                                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.4, marginBottom: '8px' }}>
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                    </svg>
                                    <div>No reviews for this spot yet.</div>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {[...reviews]
                                        .sort((a, b) => {
                                            if (sortBy === 'newest') return new Date(b.created_at) - new Date(a.created_at);
                                            // Calculate average rating for sorting if specific rating not available? 
                                            // For now, let's assume we sort by created_at primary, but if ratings exist:
                                            // Let's just do Newest for now as primary, others if data exists.
                                            // Actually, the user asked for categories. 
                                            // Let's assume 'rating_outlets' is a proxy for quality if present, or just sort by text length/helpfulness?
                                            // Simpler: Just Newest/Oldest for now, or Mock the rating sort if data is missing.
                                            // Correction: The table has rating_outlets, etc. Let's average them.

                                            const getAvg = (r) => {
                                                const vals = [r.rating_outlets, r.rating_temperature, r.rating_bathroom, r.rating_food].filter(v => v);
                                                if (!vals.length) return 0;
                                                return vals.reduce((a, b) => a + b, 0) / vals.length;
                                            };

                                            if (sortBy === 'rating_high') return getAvg(b) - getAvg(a);
                                            if (sortBy === 'rating_low') return getAvg(a) - getAvg(b);
                                            return new Date(b.created_at) - new Date(a.created_at);
                                        })
                                        .map(review => (
                                            <div
                                                key={review.id || Math.random()}
                                                style={{
                                                    padding: '14px',
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    borderRadius: '10px',
                                                    border: '1px solid var(--border-color)'
                                                }}
                                            >
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                        <span style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                                                            {review.user_id ? 'Verified Student' : 'Anonymous'}
                                                        </span>
                                                        {/* Display Ratings if they exist */}
                                                        {(review.rating_outlets || review.rating_temperature) && (
                                                            <div style={{ display: 'flex', gap: '8px', fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px', alignItems: 'center' }}>
                                                                {review.rating_outlets && (
                                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                                            <path d="M12 22v-5" /><path d="M9 8V2" /><path d="M15 8V2" /><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />
                                                                        </svg>
                                                                        {review.rating_outlets}/5
                                                                    </span>
                                                                )}
                                                                {review.rating_temperature && (
                                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                                            <path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z" />
                                                                        </svg>
                                                                        {review.rating_temperature}/5
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                                        {formatDate(review.created_at)}
                                                    </span>
                                                </div>
                                                <p style={{ margin: 0, color: 'var(--text-primary)', lineHeight: '1.4', fontSize: '0.95rem' }}>
                                                    {review.text ? review.text.replace(/\[SpotID:.*?\]\s*/, '') : ''}
                                                </p>
                                            </div>
                                        ))}
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
                
                {/* Explicit spacer to fix iOS/Safari bugs ignoring paddingBottom on scroll containers */}
                <div className="bottom-scroll-spacer" />
            </div>
        </div>
        <ImageViewer
            images={heroImage ? [heroImage] : []}
            initialIndex={0}
            isOpen={isImageViewerOpen}
            onClose={() => setIsImageViewerOpen(false)}
            allowZoom={false}
        />
        </>
    );
}