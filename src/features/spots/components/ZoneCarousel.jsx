// src/components/ZoneCarousel.jsx
import { motion } from 'framer-motion';
import AmenityIcon from '../../../features/spots/components/AmenityIcon';

export default function ZoneCarousel({ zones, selectedZone, onSelectZone }) {
    return (
        <div className="zone-carousel-container" style={{ marginBottom: '24px' }}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginBottom: '12px',
                padding: '0 4px'
            }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)' }}>Find Your Spot</h3>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {zones.length} zones available
                </span>
            </div>

            <div style={{
                display: 'flex',
                gap: '12px',
                overflowX: 'auto',
                paddingBottom: '12px',
                scrollbarWidth: 'none', // Hide scrollbar Firefox
                msOverflowStyle: 'none',  // Hide scrollbar IE/Edge
                padding: '0 4px 12px 4px' // Padding for shadow clipping
            }}>
                {/* "All" Option */}
                <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onSelectZone(null)}
                    style={{
                        flex: '0 0 auto',
                        padding: '12px 20px',
                        borderRadius: '16px',
                        border: 'none',
                        backgroundColor: !selectedZone ? 'var(--text-primary)' : 'var(--bg-secondary)',
                        color: !selectedZone ? 'var(--bg-primary)' : 'var(--text-primary)',
                        fontSize: '1rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        boxShadow: !selectedZone ? '0 4px 12px rgba(0,0,0,0.2)' : '0 2px 6px rgba(0,0,0,0.05)',
                        transition: 'all 0.2s',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: '80px'
                    }}
                >
                    All
                </motion.button>

                {zones.map((zone) => {
                    const isSelected = selectedZone?.id === zone.id;
                    return (
                        <motion.div
                            key={zone.id}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => onSelectZone(zone)}
                            style={{
                                flex: '0 0 200px', // Fixed width cards
                                padding: '16px',
                                borderRadius: '16px',
                                backgroundColor: isSelected ? 'rgba(0, 123, 255, 0.1)' : 'var(--bg-secondary)',
                                border: isSelected ? '2px solid #007bff' : '1px solid var(--border-color)',
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                height: '110px',
                                position: 'relative',
                                overflow: 'hidden',
                                boxShadow: isSelected ? '0 4px 12px rgba(0, 123, 255, 0.15)' : '0 2px 8px rgba(0,0,0,0.05)',
                                transition: 'border 0.2s'
                            }}
                        >
                            {/* Vibe Badge */}
                            <div style={{
                                position: 'absolute',
                                top: '12px',
                                right: '12px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                textTransform: 'uppercase',
                                color: isSelected ? '#007bff' : 'var(--text-secondary)',
                                backgroundColor: isSelected ? 'white' : 'var(--bg-primary)',
                                padding: '4px 8px',
                                borderRadius: '6px'
                            }}>
                                {zone.vibe}
                            </div>

                            {/* Content */}
                            <div>
                                <div style={{
                                    fontWeight: '700',
                                    fontSize: '1.05rem',
                                    color: isSelected ? '#007bff' : 'var(--text-primary)',
                                    marginBottom: '4px'
                                }}>
                                    {zone.name}
                                </div>
                                <div style={{
                                    fontSize: '0.85rem',
                                    color: 'var(--text-secondary)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                }}>
                                    <AmenityIcon type={zone.mainAmenity} size={14} />
                                    {zone.amenityLabel}
                                </div>
                            </div>

                            {/* Footer / Busyness */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: isSelected ? '#007bff' : 'var(--text-secondary)' }}>
                                <span
                                    style={{
                                        width: '8px',
                                        height: '8px',
                                        borderRadius: '50%',
                                        backgroundColor: zone.busyness < 50 ? '#22c55e' : zone.busyness < 80 ? '#eab308' : '#ef4444'
                                    }}
                                />
                                {zone.busyness < 50 ? 'Quiet' : zone.busyness < 80 ? 'Moderate' : 'Busy'}
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
