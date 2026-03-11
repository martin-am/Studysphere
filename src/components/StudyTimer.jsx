import { useState, useEffect, useRef } from 'react';

export default function StudyTimer({ active, durationMinutes = 25, onComplete, onStop }) {
    const [timeLeft, setTimeLeft] = useState(durationMinutes * 60);
    const [isActive, setIsActive] = useState(active);
    const [progress, setProgress] = useState(0);

    const timerRef = useRef(null);

    useEffect(() => {
        setIsActive(active);
    }, [active]);

    useEffect(() => {
        if (isActive && timeLeft > 0) {
            timerRef.current = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current);
                        if (onComplete) onComplete();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        } else {
            clearInterval(timerRef.current);
        }

        return () => clearInterval(timerRef.current);
    }, [isActive, timeLeft, onComplete]);

    // Update progress bar
    useEffect(() => {
        const totalSeconds = durationMinutes * 60;
        const elapsed = totalSeconds - timeLeft;
        setProgress((elapsed / totalSeconds) * 100);
    }, [timeLeft, durationMinutes]);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const toggleTimer = () => {
        setIsActive(!isActive);
    };

    const stopTimer = () => {
        setIsActive(false);
        if (onStop) onStop();
    };

    return (
        <div style={{
            backgroundColor: 'var(--bg-secondary)',
            padding: '16px',
            borderRadius: '16px',
            marginTop: '16px',
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
            width: '100%',
            maxWidth: '300px'
        }}>
            <div style={{
                fontSize: '32px',
                fontWeight: 'bold',
                fontVariantNumeric: 'tabular-nums',
                color: timeLeft < 60 ? '#ef4444' : 'var(--text-primary)'
            }}>
                {formatTime(timeLeft)}
            </div>

            {/* Progress Bar */}
            <div style={{
                width: '100%',
                height: '8px',
                backgroundColor: 'var(--bg-tertiary, #e5e5e5)',
                borderRadius: '4px',
                overflow: 'hidden'
            }}>
                <div style={{
                    width: `${progress}%`,
                    height: '100%',
                    backgroundColor: '#007bff', // Or dynamic color
                    transition: 'width 1s linear'
                }} />
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                <button
                    onClick={toggleTimer}
                    style={{
                        padding: '8px 16px',
                        borderRadius: '20px',
                        border: 'none',
                        backgroundColor: isActive ? '#f59e0b' : '#22c55e',
                        color: 'white',
                        fontWeight: '600',
                        cursor: 'pointer'
                    }}
                >
                    {isActive ? 'Pause' : 'Resume'}
                </button>
                <button
                    onClick={stopTimer}
                    style={{
                        padding: '8px 16px',
                        borderRadius: '20px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'transparent',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer'
                    }}
                >
                    Stop
                </button>
            </div>

            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {isActive ? 'Focus mode active' : 'Session paused'}
            </div>
        </div>
    );
}
