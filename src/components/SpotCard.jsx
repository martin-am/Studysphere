// src/components/SpotCard.jsx
import { motion } from 'framer-motion';
import AmenityIcon from './AmenityIcon';
import { getHeroImage } from './SpotHero';

export default function SpotCard({ spot, isSelected, onClick, style = {} }) {
    return (
        <motion.div
            layoutId={`spot-card-container-${spot.id}`}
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
            {spot.currentStatus && spot.currentStatus !== 'Unknown' && (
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
                    {spot.currentStatus}
                </div>
            )}

            {/* Thumbnail Image */}
            <div style={{ height: '120px', overflow: 'hidden', position: 'relative' }}>
                <motion.img
                    layoutId={`spot-img-${spot.id}`}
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
                    gap: '2px'
                }}>
                    <span style={{ color: '#fbbf24' }}>★</span> {spot.avgRating}
                </div>
            </div>

            {/* Card Content */}
            <div style={{ padding: '12px', flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ fontWeight: '600', fontSize: '1rem', lineHeight: '1.2', color: 'var(--text-primary)' }}>
                    {spot.name}
                </div>

                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {spot.reviewCount || 0} reviews
                </div>

                <div style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '4px',
                    marginTop: 'auto'
                }}>
                    {spot.amenities.slice(0, 3).map((a, i) => (
                        <span key={i} style={{
                            backgroundColor: 'var(--bg-tertiary)',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            whiteSpace: 'nowrap',
                            display: 'flex', alignItems: 'center', gap: '4px'
                        }}>
                            <AmenityIcon type={a} size={12} />
                            {a === 'wifi' ? 'WiFi' : a === 'outlets' ? 'Power' : a}
                        </span>
                    ))}
                </div>
            </div>
        </motion.div>
    );
}
