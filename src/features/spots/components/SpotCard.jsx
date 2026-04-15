import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AmenityIcon from '../../../features/spots/components/AmenityIcon';
import BusynessBar from '../../../features/maps/components/BusynessBar';
import { getHeroImage } from '../../../features/spots/components/SpotHero';
import { useFavorites } from '../../../features/spots/hooks/useFavorites';
import AuthRequiredModal from '../../../components/AuthRequiredModal';

export default function SpotCard({ spot, isSelected, onClick, style = {}, verboseStatus = false, showFavorite = true, showLiveStatus = false, disableSharedLayout = false, viewMode = 'list' }) {
    const { favorites, toggleFavorite, isAuthed } = useFavorites();
    const [showAuthModal, setShowAuthModal] = useState(false);

    const handleFavoriteClick = (e) => {
        e.stopPropagation();
        if (!isAuthed) {
            setShowAuthModal(true);
            return;
        }
        toggleFavorite(spot.id);
    };

    const getStatusLabel = (status) => {
        if (!status || status === 'Unknown') return null;
        if (!verboseStatus) return status; // Return "Free", "Busy", "Class"

        // Return verbose "is Free", "is Busy", "has Class"
        if (status === 'Free') return 'is Free';
        if (status === 'Busy') return 'is Busy';
        if (status === 'Class') return 'has Class';
        return status;
    };

    const statusLabel = getStatusLabel(spot.currentStatus);

    const getAmenityList = (amenities) => {
        if (!amenities) return [];
        if (Array.isArray(amenities)) return amenities;

        const list = [];
        if (amenities.hasWifi) list.push('wifi');
        if (amenities.hasOutlets) list.push('outlets');
        if (amenities.isQuiet) list.push('noise');
        if (amenities.hasFood) list.push('food');
        if (amenities.hasComputers) list.push('computers');
        if (amenities.hasWhiteboards) list.push('whiteboards');
        if (amenities.hasPrinters) list.push('printers');
        return list;
    };

    const amenityList = getAmenityList(spot.amenities);
    const reviewCount = Number(spot.reviewCount || 0);
    const avgRatingNum = Number(spot.avgRating || 0);
    const hasReviews = reviewCount > 0 && Number.isFinite(avgRatingNum) && avgRatingNum > 0;

    const cardLayoutProps = disableSharedLayout ? {} : { layoutId: `spot-card-container-${spot.id}` };
    const imgLayoutProps = disableSharedLayout ? {} : { layoutId: `spot-img-${spot.id}` };

    return (
        <>
            <motion.div
                {...cardLayoutProps}
                id={`spot-card-${spot.id}`}
                onClick={onClick}
                whileTap={{ scale: 0.98 }}
                whileHover={{ scale: 1.02 }}
                animate={{
                    scale: isSelected ? 1.02 : 1,
                    borderColor: isSelected ? '#007bff' : 'var(--border-color)',
                    boxShadow: isSelected ? '0 4px 12px rgba(0, 123, 255, 0.2)' : '0 2px 8px rgba(0,0,0,0.05)'
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                style={{
                    backgroundColor: isSelected ? 'var(--bg-primary)' : 'var(--bg-secondary)',
                    borderRadius: '16px',
                    border: '1px solid var(--border-color)', // Default, overridden by animate
                    overflow: 'hidden',
                    cursor: 'pointer',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    ...style
                }}
            >
                {/* Status Badge */}
                {statusLabel && (
                    <div style={{
                        position: 'absolute',
                        top: '8px',
                        left: '8px',
                        backgroundColor: spot.currentStatus === 'Free' ? '#4caf50' : spot.currentStatus === 'Busy' ? '#f44336' : '#ff9800',
                        color: 'white',
                        fontSize: '0.7rem',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        fontWeight: '700',
                        zIndex: 10,
                        boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                        textTransform: 'uppercase'
                    }}>
                        {statusLabel}
                    </div>
                )}

                {/* Favorite Button (Top Right) */}
                {showFavorite && (
                    <button
                        onClick={handleFavoriteClick}
                        style={{
                            position: 'absolute',
                            top: '8px',
                            right: '8px',
                            background: 'rgba(0,0,0,0.3)',
                            backdropFilter: 'blur(4px)',
                            border: 'none',
                            borderRadius: '50%',
                            width: '32px',
                            height: '32px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            zIndex: 10,
                            transition: 'transform 0.2s',
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
                    >
                        <AmenityIcon
                            type="heart"
                            size={18}
                            style={{
                                fill: favorites.includes(spot.id) ? '#ff4081' : 'none',
                                stroke: favorites.includes(spot.id) ? '#ff4081' : 'white',
                                strokeWidth: 2
                            }}
                        />
                    </button>
                )}

                {/* Thumbnail Image */}
                <div className="spot-card-hero" style={{ 
                    height: viewMode === 'grid-small' ? '80px' : 
                            viewMode === 'grid' ? '120px' : 
                            '160px', 
                    overflow: 'hidden', 
                    position: 'relative' 
                }}>
                    <motion.img
                        {...imgLayoutProps}
                        src={getHeroImage(spot)}
                        alt={spot.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        decoding="async"
                    />

                    {/* Rating Badge Overlay */}
                    <div style={{
                        position: 'absolute',
                        bottom: '8px',
                        right: '8px',
                        backgroundColor: 'rgba(0,0,0,0.6)',
                        backdropFilter: 'blur(4px)',
                        color: 'white',
                        fontSize: viewMode === 'grid-small' ? '0.65rem' : '0.75rem',
                        padding: viewMode === 'grid-small' ? '2px 4px' : '2px 6px',
                        borderRadius: '6px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                    }}>
                        {hasReviews ? (
                            <>
                                <span style={{ color: '#fbbf24' }}>★</span>
                                {avgRatingNum.toFixed(1)}
                            </>
                        ) : (
                            <span>{viewMode === 'grid-small' ? 'New' : 'No reviews yet'}</span>
                        )}
                    </div>
                </div>

                {/* Card Content */}
                <div className="spot-card-content" style={{ padding: '12px', flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                        <div className="spot-card-title" style={{ 
                            fontWeight: '600', 
                            fontSize: viewMode === 'grid-small' ? '0.85rem' : '1rem', 
                            lineHeight: '1.2', 
                            color: 'var(--text-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            width: '100%'
                        }}>
                            {spot.name}
                        </div>
                    </div>

                    {viewMode === 'list' && (
                        <>
                            {showLiveStatus && (
                                <BusynessBar percentage={spot.busynessPercentage || 0} showLabel={true} />
                            )}

                            <div className="spot-card-reviews" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                {reviewCount > 0 ? `${reviewCount} review${reviewCount === 1 ? '' : 's'}` : 'No reviews yet'}
                            </div>

                            <div className="spot-card-amenities" style={{
                                fontSize: '0.75rem',
                                color: 'var(--text-secondary)',
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '4px',
                                marginTop: 'auto'
                            }}>
                                {amenityList.slice(0, 3).map((a, i) => (
                                    <span key={i} style={{
                                        backgroundColor: 'var(--bg-tertiary)',
                                        padding: '2px 8px',
                                        borderRadius: '12px',
                                        whiteSpace: 'nowrap',
                                        display: 'flex', alignItems: 'center', gap: '4px'
                                    }}>
                                        <AmenityIcon type={a} size={12} />
                                        {a === 'wifi' ? 'WiFi' : a === 'outlets' ? 'Power' : a === 'noise' ? 'Quiet' : a === 'food' ? 'Food' : a}
                                    </span>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </motion.div>

            <AuthRequiredModal
                isOpen={showAuthModal}
                onClose={() => setShowAuthModal(false)}
                message="Sign in to favorite spots."
            />
        </>
    );
}
