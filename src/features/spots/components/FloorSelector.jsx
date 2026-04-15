// src/components/FloorSelector.jsx

export default function FloorSelector({ floors, selectedFloorId, onSelect }) {
    return (
        <div style={{
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            padding: '10px 12px',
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
                            border: isSelected ? '1px solid #0c2340' : '1px solid var(--border-color)',
                            background: isSelected ? '#0c2340' : 'var(--bg-primary)',
                            padding: '7px 15px',
                            borderRadius: '999px',
                            cursor: 'pointer',
                            fontSize: '0.88rem',
                            fontWeight: isSelected ? '700' : '600',
                            color: isSelected ? '#fff' : 'var(--text-secondary)',
                            whiteSpace: 'nowrap',
                            transition: 'background 0.16s ease, border-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease',
                            boxShadow: isSelected ? '0 2px 8px rgba(12, 35, 64, 0.2)' : 'none',
                        }}
                    >
                        {floor.label}
                    </button>
                );
            })}
        </div>
    );
}
