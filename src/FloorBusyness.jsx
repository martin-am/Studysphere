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

    // Define floors based on building
    const getFloors = () => {
        if (spot.name.includes("Homer Babbidge")) {
            return [
                { name: "Floor 4", busyness: 65, capacity: "Moderate" },
                { name: "Floor 3", busyness: 85, capacity: "Very Busy" },
                { name: "Floor 2", busyness: 45, capacity: "Quiet" },
                { name: "Floor 1", busyness: 90, capacity: "Full" },
                { name: "Basement 1", busyness: 30, capacity: "Quiet" },
                { name: "Basement 2", busyness: 15, capacity: "Empty" },
            ];
        }
        // Generic floors for other buildings
        return [
            { name: "Floor 3", busyness: Math.floor(Math.random() * 40) + 20, capacity: "Quiet" },
            { name: "Floor 2", busyness: Math.floor(Math.random() * 60) + 30, capacity: "Moderate" },
            { name: "Floor 1", busyness: Math.floor(Math.random() * 50) + 40, capacity: "Busy" },
        ];
    };

    const floors = getFloors();

    const getBusynessColor = (pct) => {
        if (pct >= 80) return '#ef4444'; // Red
        if (pct >= 60) return '#f59e0b'; // Orange
        if (pct >= 40) return '#eab308'; // Yellow
        return '#22c55e'; // Green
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
            height: '200px',
            backgroundImage: `url(${spot.imageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
        },
        overlay: {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.7))',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            padding: '20px',
        },
        backButton: {
            position: 'absolute',
            top: '16px',
            left: '16px',
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            border: 'none',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '20px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            zIndex: 10,
        },
        title: {
            color: 'white',
            margin: 0,
            fontSize: '1.8rem',
            fontWeight: '700',
            textShadow: '0 2px 4px rgba(0,0,0,0.3)',
        },
        subtitle: {
            color: 'rgba(255, 255, 255, 0.9)',
            margin: '4px 0 0 0',
            fontSize: '1rem',
        },
        content: {
            padding: '20px',
        },
        sectionTitle: {
            fontSize: '1.2rem',
            fontWeight: '600',
            marginBottom: '16px',
            color: 'var(--text-primary)',
        },
        floorList: {
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
        },
        floorCard: {
            backgroundColor: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '16px',
            border: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
        },
        floorInfo: {
            flex: 1,
        },
        floorName: {
            fontSize: '1rem',
            fontWeight: '600',
            color: 'var(--text-primary)',
            marginBottom: '4px',
        },
        floorStatus: {
            fontSize: '0.85rem',
            color: 'var(--text-secondary)',
        },
        busynessIndicator: {
            width: '80px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: '4px',
        },
        percentage: {
            fontSize: '1.1rem',
            fontWeight: '700',
        },
        barTrack: {
            width: '100%',
            height: '6px',
            backgroundColor: 'var(--border-color)',
            borderRadius: '3px',
            overflow: 'hidden',
        },
        barFill: {
            height: '100%',
            borderRadius: '3px',
        },
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <button style={styles.backButton} onClick={() => navigate('/spots')}>
                    ←
                </button>
                <div style={styles.overlay}>
                    <h1 style={styles.title}>{spot.name}</h1>
                    <p style={styles.subtitle}>{spot.reviewCount} Reviews • {spot.rating} ★</p>
                </div>
            </div>

            <div style={styles.content}>
                <h2 style={styles.sectionTitle}>Live Floor Busyness</h2>

                <div style={styles.floorList}>
                    {floors.map((floor) => (
                        <div
                            key={floor.name}
                            style={{ ...styles.floorCard, cursor: 'pointer', transition: 'transform 0.2s', ':hover': { transform: 'scale(1.02)' } }}
                            onClick={() => navigate(`/spots/${buildingId}/floors/${buildingId}_${floor.name.replace(/\s+/g, '')}`)}
                        >
                            <div style={styles.floorInfo}>
                                <div style={styles.floorName}>{floor.name}</div>
                                <div style={styles.floorStatus}>{floor.capacity}</div>
                            </div>

                            <div style={styles.busynessIndicator}>
                                <span style={{ ...styles.percentage, color: getBusynessColor(floor.busyness) }}>
                                    {floor.busyness}%
                                </span>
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
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
