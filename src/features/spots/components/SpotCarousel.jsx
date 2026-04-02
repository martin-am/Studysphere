// src/components/SpotCarousel.jsx
import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import AmenityIcon from '../../../features/spots/components/AmenityIcon';
import { getHeroImage } from '../../../features/spots/components/SpotHero';

export default function SpotCarousel({ spots, selectedSpot, onSelectSpot }) {
    const carouselRef = useRef(null);

    // Scroll to selected spot when it changes mostly ensures it's in view
    useEffect(() => {
        if (selectedSpot && carouselRef.current) {
            // Find the element
            const selectedEl = document.getElementById(`spot-card-${selectedSpot.id}`);
            if (selectedEl) {
                selectedEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            }
        }
    }, [selectedSpot]);

    return (
        <div className="spot-carousel-container" style={{ marginBottom: '20px' }}>
            <h3 style={{ margin: '0 0 12px 4px', fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                Spots on this Floor
            </h3>

            <div
                ref={carouselRef}
                style={{
                    display: 'flex',
                    gap: '12px',
                    overflowX: 'auto',
                    paddingBottom: '12px',
                    paddingLeft: '4px',
                    paddingRight: '4px',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                    scrollSnapType: 'x mandatory'
                }}
            >
                {spots.map((spot) => {
                    const isSelected = selectedSpot?.id === spot.id;
                    const reviewCount = Number(spot.reviewCount || 0);
                    const avgRatingNum = Number(spot.avgRating || 0);
                    const hasReviews = reviewCount > 0 && Number.isFinite(avgRatingNum) && avgRatingNum > 0;

                    return (
                        <motion.div
                            layoutId={`spot-card-container-${spot.id}`}
                            id={`spot-card-${spot.id}`}
                            key={spot.id}
                            onClick={() => onSelectSpot(spot)}
                            whileTap={{ scale: 0.98 }}
                            style={{
                                flex: '0 0 160px',
                                scrollSnapAlign: 'center',
                                backgroundColor: isSelected ? 'var(--bg-primary)' : 'var(--bg-secondary)',
                                borderRadius: '16px',
                                border: isSelected ? '2px solid #007bff' : '1px solid var(--border-color)',
                                overflow: 'hidden',
                                cursor: 'pointer',
                                position: 'relative',
                                boxShadow: isSelected ? '0 4px 12px rgba(0, 123, 255, 0.2)' : '0 2px 8px rgba(0,0,0,0.05)',
                                transition: 'border 0.2s, box-shadow 0.2s',
                                height: '180px',
                                display: 'flex',
                                flexDirection: 'column'
                            }}
                        >
                            {/* Thumbnail Image */}
                            <div style={{ height: '100px', overflow: 'hidden', position: 'relative' }}>
                                <motion.img
                                    layoutId={`spot-img-${spot.id}`} // Shared element key (though used for crossfade in sheet mainly)
                                    src={getHeroImage(spot)}
                                    alt={spot.name}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />

                                {/* Rating Badge Overlay */}
                                <div style={{
                                    position: 'absolute',
                                    bottom: '8px',
                                    right: '8px',
                                    backgroundColor: 'rgba(0,0,0,0.6)',
                                    backdropFilter: 'blur(4px)',
                                    color: 'white',
                                    fontSize: '0.75rem',
                                    padding: '2px 6px',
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
                                        <span>No reviews yet</span>
                                    )}
                                </div>
                            </div>

                            {/* Card Content */}
                            <div style={{ padding: '10px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                <div style={{ fontWeight: '600', fontSize: '0.9rem', lineHeight: '1.2', color: 'var(--text-primary)' }}>
                                    {spot.name}
                                </div>

                                <div style={{
                                    fontSize: '0.75rem',
                                    color: 'var(--text-secondary)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '4px',
                                    marginTop: '4px'
                                }}>
                                    {spot.amenities.slice(0, 2).map((a, i) => (
                                        <span key={i} style={{
                                            backgroundColor: 'var(--bg-tertiary)',
                                            padding: '2px 6px',
                                            borderRadius: '4px',
                                            whiteSpace: 'nowrap'
                                        }}>
                                            {a === 'wifi' ? 'WiFi' : a === 'outlets' ? 'Pwr' : a === 'food' ? 'Food' : a}
                                        </span>
                                    ))}
                                    {spot.amenities.length > 2 && <span>+{spot.amenities.length - 2}</span>}
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
