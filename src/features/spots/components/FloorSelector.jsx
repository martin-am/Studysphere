import { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function FloorSelector({ floors, selectedFloorId, onSelect }) {
    const scrollRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const checkScroll = () => {
        if (scrollRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
            setCanScrollLeft(scrollLeft > 0);
            setCanScrollRight(Math.ceil(scrollLeft + clientWidth) < scrollWidth - 1);
        }
    };

    useEffect(() => {
        checkScroll();
        const timeout = setTimeout(checkScroll, 100);
        window.addEventListener('resize', checkScroll);
        return () => {
            window.removeEventListener('resize', checkScroll);
            clearTimeout(timeout);
        };
    }, [floors]);

    return (
        <div className="scroll-arrow-container">
            {canScrollLeft && (
                <button 
                  type="button"
                  className="scroll-arrow-btn scroll-arrow-btn--left" 
                  onClick={() => scrollRef.current.scrollBy({ left: -150, behavior: 'smooth' })}
                >
                    <ChevronLeft size={20} strokeWidth={2.5} />
                </button>
            )}
            
            <div 
                ref={scrollRef}
                onScroll={checkScroll}
                style={{
                    display: 'flex',
                    flex: 1,
                    gap: '8px',
                    overflowX: 'auto',
                    padding: '10px 12px',
                    borderBottom: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-primary)',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                    scrollBehavior: 'smooth'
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
            
            {canScrollRight && (
                <button 
                  type="button"
                  className="scroll-arrow-btn scroll-arrow-btn--right" 
                  onClick={() => scrollRef.current.scrollBy({ left: 150, behavior: 'smooth' })}
                >
                    <ChevronRight size={20} strokeWidth={2.5} />
                </button>
            )}
        </div>
    );
}
