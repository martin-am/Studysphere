// src/FloorBusyness.jsx
import { useParams, useNavigate } from 'react-router-dom';
// import { studySpots } from './studySpotsData'; // Removed static import
import { useSpots } from './context/SpotsContext';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import AmenityIcon from './components/AmenityIcon';

export default function FloorBusyness() {
    const { buildingId } = useParams();
    const navigate = useNavigate();
    const { spots } = useSpots(); // Use context data
    const spot = spots.find(s => s.id === parseInt(buildingId));

    if (!spot) {
        return <div style={{ padding: '20px', textAlign: 'center' }}>Building not found</div>;
    }

    // Define floors based on building with RICH data
    const getFloors = () => {
        if (spot.name.includes("Homer Babbidge")) {
            return [
                { name: "Floor 4", busyness: 65, capacity: "Moderate", tags: ["Silent Study"], amenities: ["outlets", "view"], description: "Perimeter seating with views." },
                { name: "Floor 3", busyness: 85, capacity: "Very Busy", tags: ["Quiet Area"], amenities: ["computers", "outlets"], description: "Individual carrels and PC stations." },
                { name: "Floor 2", busyness: 45, capacity: "Quiet", tags: ["Collaborative"], amenities: ["whiteboards", "food"], description: "Group tables near the cafe." },
                { name: "Floor 1", busyness: 90, capacity: "Full", tags: ["Social"], amenities: ["printers", "help_desk"], description: "High traffic, active environment." },
                { name: "Basement 1", busyness: 30, capacity: "Quiet", tags: ["Deep Focus"], amenities: ["archives", "outlets"], description: "Isolated desks, very quiet." },
                { name: "Basement 2", busyness: 15, capacity: "Empty", tags: ["Hidden Gem"], amenities: ["labs"], description: "Computer labs and classrooms." },
            ];
        }
        // Generic floors for other buildings
        return [
            { name: "Floor 3", busyness: Math.floor(Math.random() * 40) + 20, capacity: "Quiet", tags: ["Study Hall"], amenities: ["outlets"] },
            { name: "Floor 2", busyness: Math.floor(Math.random() * 60) + 30, capacity: "Moderate", tags: ["Group Work"], amenities: ["whiteboards"] },
            { name: "Floor 1", busyness: Math.floor(Math.random() * 50) + 40, capacity: "Busy", tags: ["Lobby"], amenities: ["vending"] },
        ];
    };

    const floors = getFloors();

    const getBusynessColor = (pct) => {
        if (pct >= 80) return '#ef4444'; // Red
        if (pct >= 60) return '#f59e0b'; // Orange
        if (pct >= 40) return '#eab308'; // Yellow
        return '#10b981'; // Green
    };

    const styles = {
        container: {
            paddingBottom: '80px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            maxWidth: '600px',
            margin: '0 auto',
            backgroundColor: 'var(--bg-primary)',
            minHeight: '100vh',
        },
        header: {
            position: 'relative',
            height: '240px', // Taller header
            backgroundImage: `url(${spot.imageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            marginBottom: '20px', // Spacing below header
        },
        overlay: {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.8))',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            padding: '24px',
        },
        backButton: {
            position: 'absolute',
            top: '16px',
            left: '16px',
            backgroundColor: 'rgba(255, 255, 255, 0.2)', // Glassy
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: 'white',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '20px',
            zIndex: 10,
            transition: 'background 0.2s',
        },
        titleBox: {
            marginBottom: '8px'
        },
        title: {
            color: 'white',
            margin: 0,
            fontSize: '2.2rem',
            fontWeight: '800',
            textShadow: '0 2px 4px rgba(0,0,0,0.5)',
            letterSpacing: '-0.5px'
        },
        subtitle: {
            color: 'rgba(255, 255, 255, 0.9)',
            margin: '4px 0 0 0',
            fontSize: '1rem',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
        },
        content: {
            padding: '0 20px',
        },
        sectionTitle: {
            fontWeight: '700',
            marginBottom: '16px',
            color: 'var(--text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            fontSize: '0.85rem'
        },
        floorList: {
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
        },
        // RICH CARD STYLES
        floorCard: {
            backgroundColor: 'var(--bg-secondary)',
            borderRadius: '16px',
            padding: '20px',
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column', // Stack contents internally
            gap: '16px',
            position: 'relative',
            transition: 'transform 0.2s, box-shadow 0.2s',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
        },
        cardTopRow: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
        },
        floorIdentify: {
            display: 'flex',
            flexDirection: 'column',
        },
        floorName: {
            fontSize: '1.25rem',
            fontWeight: '700',
            color: 'var(--text-primary)',
            marginBottom: '4px',
        },
        floorMeta: {
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            alignItems: 'center'
        },
        tagBadge: {
            fontSize: '0.75rem',
            fontWeight: '600',
            padding: '4px 8px',
            borderRadius: '6px',
            backgroundColor: 'rgba(0, 123, 255, 0.1)',
            color: '#007bff',
            textTransform: 'uppercase'
        },
        capacityBadge: {
            fontSize: '0.75rem',
            color: 'var(--text-secondary)',
        },
        busynessSection: {
            marginTop: '8px'
        },
        busynessHeader: {
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.85rem',
            marginBottom: '6px',
            fontWeight: '500'
        },
        barTrack: {
            width: '100%',
            height: '8px',
            backgroundColor: 'var(--border-color)',
            borderRadius: '4px',
            overflow: 'hidden',
        },
        barFill: {
            height: '100%',
            borderRadius: '4px',
            transition: 'width 0.5s ease-out'
        },
        cardFooter: {
            marginTop: '4px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid var(--border-color)', // Subtle separator
            paddingTop: '12px'
        },
        amenitiesList: {
            display: 'flex',
            gap: '12px',
            fontSize: '1.1rem'
        },
        chevron: {
            color: 'var(--text-secondary)',
            fontSize: '1.2rem',
            fontWeight: 'bold'
        }
    };

    return (
        <div style={styles.container}>
            <motion.div
                layoutId={`image-${spot.id}`}
                style={styles.header}
            >
                <button
                    style={styles.backButton}
                    onClick={() => navigate('/spots')}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.3)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)'}
                >
                    ←
                </button>
                <div style={styles.overlay}>
                    <div style={styles.titleBox}>
                        <motion.h1
                            layoutId={`title-${spot.id}`}
                            style={styles.title}
                        >
                            {spot.name}
                        </motion.h1>
                    </div>
                    <p style={styles.subtitle}>
                        <span style={{ color: '#fbbf24' }}>★ {spot.rating}</span>
                        <span>•</span>
                        <span>{spot.reviewCount} Reviews</span>
                    </p>
                </div>
            </motion.div>

            <motion.div
                style={styles.content}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.4, ease: "easeOut" }}
            >
                <h2 style={styles.sectionTitle}>Live Floor Status</h2>

                <div style={styles.floorList}>
                    {floors.map((floor) => (
                        <motion.div
                            layoutId={`floor-container-${buildingId}_${floor.name.replace(/\s+/g, '')}`}
                            key={floor.name}
                            style={styles.floorCard}
                            onClick={() => navigate(`/spots/${buildingId}/floors/${buildingId}_${floor.name.replace(/\s+/g, '')}`)}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.08)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)';
                            }}
                        >
                            {/* Top Row: Name & Tags */}
                            <div style={styles.cardTopRow}>
                                <div style={styles.floorIdentify}>
                                    <div style={styles.floorName}>{floor.name}</div>
                                    <div style={styles.floorMeta}>
                                        {floor.tags && floor.tags.map(tag => (
                                            <span key={tag} style={styles.tagBadge}>{tag}</span>
                                        ))}
                                        {floor.description && (
                                            <span style={styles.capacityBadge}>• {floor.description}</span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Middle: Busyness Bar */}
                            <div style={styles.busynessSection}>
                                <div style={styles.busynessHeader}>
                                    <span style={{ color: getBusynessColor(floor.busyness), fontWeight: 'bold' }}>
                                        {floor.capacity} ({floor.busyness}%)
                                    </span>
                                    <span style={{ color: 'var(--text-secondary)' }}>Live</span>
                                </div>
                                <div style={styles.barTrack}>
                                    <div
                                        style={{
                                            ...styles.barFill,
                                            width: `${floor.busyness}%`,
                                            backgroundColor: getBusynessColor(floor.busyness),
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Bottom: Amenities & CTA */}
                            <div style={styles.cardFooter}>
                                <div style={styles.amenitiesList}>
                                    {floor.amenities && floor.amenities.map(a => (
                                        <span key={a} title={a} style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}>
                                            <AmenityIcon type={a} size={18} />
                                        </span>
                                    ))}
                                </div>
                                <div style={styles.chevron}>Details →</div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </motion.div>
        </div>
    );
}
