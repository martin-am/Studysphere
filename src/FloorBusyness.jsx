// src/FloorBusyness.jsx
import { useParams, useNavigate } from 'react-router-dom';
import { studySpots } from './studySpotsData';
import { useState, useEffect } from 'react';

export default function FloorBusyness() {
    const { buildingId } = useParams();
    const navigate = useNavigate();
    const spot = studySpots.find(s => s.id === parseInt(buildingId));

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

    // Helper to get Icon for amenity
    const getAmenityIcon = (type) => {
        const iconStyle = { width: '18px', height: '18px', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

        switch (type) {
            case 'outlets': // Plug
                return (
                    <svg style={iconStyle} viewBox="0 0 24 24">
                        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 7.76l2.83-2.83M2 12h20" strokeOpacity="0" />
                        <path d="M6 7v6a5 5 0 0 0 5 5h2a5 5 0 0 0 5-5V7M9 3v4M15 3v4" />
                    </svg>
                );
            case 'view': // Sun/Window
                return (
                    <svg style={iconStyle} viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="5" />
                        <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                    </svg>
                );
            case 'computers': // Monitor
                return (
                    <svg style={iconStyle} viewBox="0 0 24 24">
                        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                        <line x1="8" y1="21" x2="16" y2="21" />
                        <line x1="12" y1="17" x2="12" y2="21" />
                    </svg>
                );
            case 'whiteboards': // Pen/Edit
                return (
                    <svg style={iconStyle} viewBox="0 0 24 24">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                );
            case 'food': // Coffee Cup
                return (
                    <svg style={iconStyle} viewBox="0 0 24 24">
                        <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                        <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                        <line x1="6" y1="1" x2="6" y2="4" />
                        <line x1="10" y1="1" x2="10" y2="4" />
                        <line x1="14" y1="1" x2="14" y2="4" />
                    </svg>
                );
            case 'printers': // Printer
                return (
                    <svg style={iconStyle} viewBox="0 0 24 24">
                        <polyline points="6 9 6 2 18 2 18 9" />
                        <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                        <rect x="6" y="14" width="12" height="8" />
                    </svg>
                );
            case 'archives': // Book
                return (
                    <svg style={iconStyle} viewBox="0 0 24 24">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                    </svg>
                );
            case 'labs': // Beaker
                return (
                    <svg style={iconStyle} viewBox="0 0 24 24">
                        <path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2" />
                        <line x1="8.5" y1="2" x2="15.5" y2="2" />
                        <line x1="10" y1="14" x2="14" y2="14" />
                    </svg>
                );
            case 'help_desk': // Info
                return (
                    <svg style={iconStyle} viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="16" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                );
            default: // Star fallback
                return (
                    <svg style={iconStyle} viewBox="0 0 24 24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                );
        }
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
            fontSize: '1.1rem',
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
            <div style={styles.header}>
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
                        <h1 style={styles.title}>{spot.name}</h1>
                    </div>
                    <p style={styles.subtitle}>
                        <span style={{ color: '#fbbf24' }}>★ {spot.rating}</span>
                        <span>•</span>
                        <span>{spot.reviewCount} Reviews</span>
                    </p>
                </div>
            </div>

            <div style={styles.content}>
                <h2 style={styles.sectionTitle}>Live Floor Status</h2>

                <div style={styles.floorList}>
                    {floors.map((floor) => (
                        <div
                            key={floor.name}
                            style={styles.floorCard}
                            onClick={() => navigate(`/spots/${buildingId}/floors/${buildingId}_${floor.name.replace(/\s+/g, '')}`)}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.08)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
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
                                            {getAmenityIcon(a)}
                                        </span>
                                    ))}
                                </div>
                                <div style={styles.chevron}>Details →</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
