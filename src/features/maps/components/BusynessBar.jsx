import React from 'react';

const BusynessBar = ({ percentage, showLabel = false }) => {
    const getBusynessColor = (pct) => {
        // 0-30: Green
        // 30-60: Yellow
        // 60-80: Orange
        // 80+: Red
        if (pct >= 80) return '#ef4444'; // Red for very busy
        if (pct >= 60) return '#f59e0b'; // Orange for moderately busy
        if (pct >= 30) return '#eab308'; // Yellow for somewhat busy
        return '#22c55e'; // Green for not busy
    };

    const getBusynessLabel = (pct) => {
        if (pct >= 80) return 'Very Busy';
        if (pct >= 60) return 'Moderately Busy';
        if (pct >= 30) return 'Somewhat Busy';
        return 'Not Busy';
    };

    // Clamp percentage
    const safePct = Math.min(Math.max(percentage || 0, 0), 100);
    const fillWidth = safePct > 0 ? `max(${safePct}%, 14px)` : '0%';

    return (
        <div className="busyness-wrapper" style={{ marginTop: '8px', marginBottom: '4px' }}>
            <div className="busyness-header" style={{ display: 'flex', justifyContent: showLabel ? 'space-between' : 'flex-end', fontSize: '0.75rem', marginBottom: '4px' }}>
                {showLabel && <span style={{ color: 'var(--text-secondary)' }}>Live Status</span>}
                <span style={{ color: getBusynessColor(safePct), fontWeight: '600' }}>
                    {getBusynessLabel(safePct)}
                </span>
            </div>
            <div className="busyness-track" style={{ height: '6px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                <div
                    className="busyness-fill"
                    style={{
                        height: '100%',
                        width: fillWidth,
                        backgroundColor: getBusynessColor(safePct),
                        transition: 'width 0.5s ease-out, background-color 0.3s ease'
                    }}
                />
            </div>
        </div>
    );
};

export default BusynessBar;
