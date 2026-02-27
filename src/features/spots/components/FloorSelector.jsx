// src/components/FloorSelector.jsx
import { motion } from 'framer-motion';

export default function FloorSelector({ floors, selectedFloorId, onSelect }) {
    return (
        <div style={{
            display: 'flex',
            gap: '12px',
            overflowX: 'auto',
            padding: '12px 16px',
            borderBottom: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-primary)',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none'
        }}>
            {floors.map((floor) => {
                const isSelected = selectedFloorId === floor.id;

                return (
                    <button
                        key={floor.id}
                        onClick={() => onSelect(floor.id)}
                        style={{
                            position: 'relative',
                            border: 'none',
                            background: 'none',
                            padding: '8px 16px',
                            borderRadius: '20px',
                            cursor: 'pointer',
                            fontSize: '0.95rem',
                            fontWeight: isSelected ? '600' : '500',
                            color: isSelected ? '#fff' : 'var(--text-secondary)',
                            zIndex: 1,
                            transition: 'color 0.2s'
                        }}
                    >
                        {isSelected && (
                            <motion.div
                                layoutId="active-floor-pill"
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    backgroundColor: '#007bff',
                                    borderRadius: '20px',
                                    zIndex: -1
                                }}
                                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                            />
                        )}
                        {floor.label}
                    </button>
                );
            })}
        </div>
    );
}
