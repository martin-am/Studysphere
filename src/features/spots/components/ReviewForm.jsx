// src/components/ReviewForm.jsx
// Inline section — uses CSS variables for theme awareness.
// Parent controls visibility via AnimatePresence; this just renders the form content.
import { useState, useCallback } from 'react';
import { supabase } from '../../../supabaseClient';
import { motion, AnimatePresence } from 'framer-motion';

// ─── SVG Icons (Lucide-style, 1.5px stroke) ────────────────────────
const icons = {
    outlet: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="4" width="16" height="16" rx="3" />
            <line x1="9" y1="9" x2="9" y2="12" />
            <line x1="15" y1="9" x2="15" y2="12" />
            <path d="M10 16h4" />
        </svg>
    ),
    temperature: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
        </svg>
    ),
    restroom: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 20V6a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v14" />
            <path d="M2 20h20" />
            <path d="M14 12v.01" />
        </svg>
    ),
    vibe: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
            <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z" />
            <path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
        </svg>
    ),
};

/** Same primary green as building Check In (BuildingExplorerPage) */
const CHECK_IN_GREEN = '#22c55e';
const CHECK_IN_GREEN_HOVER = '#16a34a';
const CHECK_IN_SHADOW = '0 2px 8px rgba(34, 197, 94, 0.25)';

const CATEGORIES = [
    { key: 'outlets', label: 'Outlet Availability', icon: icons.outlet },
    { key: 'temperature', label: 'Temperature', icon: icons.temperature },
    { key: 'bathroom', label: 'Restroom Access', icon: icons.restroom },
    { key: 'food', label: 'Vibe / Noise Level', icon: icons.vibe },
];

// ─── Star Rating (amber-400 active, theme-aware inactive) ───────────
function StarRating({ value, onChange }) {
    const [hovered, setHovered] = useState(0);

    return (
        <div style={{ display: 'flex', gap: '2px' }}>
            {[1, 2, 3, 4, 5].map(star => {
                const isActive = star <= (hovered || value);
                return (
                    <motion.button
                        key={star}
                        type="button"
                        onClick={() => onChange(star)}
                        onMouseEnter={() => setHovered(star)}
                        onMouseLeave={() => setHovered(0)}
                        whileTap={{ scale: 0.85 }}
                        style={{
                            background: 'none',
                            border: 'none',
                            padding: '3px',
                            cursor: 'pointer',
                            display: 'flex',
                            lineHeight: 0,
                        }}
                    >
                        <svg
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill={isActive ? '#fbbf24' : 'none'}
                            stroke={isActive ? '#fbbf24' : 'var(--border-color)'}
                            strokeWidth="1.5"
                            strokeLinejoin="round"
                            style={{ transition: 'fill 0.15s, stroke 0.15s' }}
                        >
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                        </svg>
                    </motion.button>
                );
            })}
        </div>
    );
}

// ─── ReviewForm (theme-aware, inline content) ───────────────────────
export default function ReviewForm({ floorId, buildingId, spotId, user, onReviewSubmitted, onCancel }) {
    const [ratings, setRatings] = useState({
        outlets: 0, temperature: 0, bathroom: 0, food: 0,
    });
    const [text, setText] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleRatingChange = useCallback((category, value) => {
        setRatings(prev => ({ ...prev, [category]: value }));
    }, []);

    const clearForm = () => {
        setRatings({ outlets: 0, temperature: 0, bathroom: 0, food: 0 });
        setText('');
        setError('');
        setSuccess(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (Object.values(ratings).some(r => r === 0)) {
            setError('Please rate all categories before submitting.');
            return;
        }

        setSubmitting(true);

        try {
            const finalText = `[SpotID: ${spotId}]\n\n${text.trim()}`;

            const { data, error: submitError } = await supabase
                .from('reviews')
                .insert({
                    floor_id: floorId,
                    building_id: buildingId,
                    user_id: user?.id || null, // Allow anonymous if table permits, but schema has FK. Wait, schema says user_id uuid null. So null is allowed.
                    rating_outlets: ratings.outlets,
                    rating_temperature: ratings.temperature,
                    rating_bathroom: ratings.bathroom,
                    rating_food: ratings.food,
                    text: finalText,
                    room_id: spotId // Assuming spotId passed is actually the room_id or we need to pass room_id explicitely.
                })
                .select()
                .single();

            if (submitError) throw submitError;

            setSuccess(true);
            if (onReviewSubmitted) {
                setTimeout(() => {
                    onReviewSubmitted({ ...data, spotId });
                    clearForm();
                }, 1200);
            }
        } catch (err) {
            console.error('Review submission error:', err);
            setError(err.message || 'Failed to submit review.');
        } finally {
            setSubmitting(false);
        }
    };

    const completedCount = Object.values(ratings).filter(r => r > 0).length;

    // ─── Success State ──────────────────────────────────────────
    if (success) {
        return (
            <div style={{ padding: '40px 0', textAlign: 'center' }}>
                <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 14 }}
                    style={{ marginBottom: '10px' }}
                >
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                </motion.div>
                <div style={{ color: 'var(--text-primary)', fontSize: '1rem', fontWeight: '600' }}>
                    Review Submitted
                </div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '4px' }}>
                    Thanks for helping others find great spots.
                </div>
            </div>
        );
    }

    // ─── Form Content ───────────────────────────────────────────
    return (
        <div style={{ paddingTop: '4px', paddingBottom: '32px', maxWidth: '500px', margin: '0 auto', width: '100%' }}>
            {/* Section title */}
            <h3 style={{
                margin: '0 0 20px 0',
                color: 'var(--text-primary)',
                fontSize: '1.2rem',
                fontWeight: '600',
                letterSpacing: '-0.01em',
            }}>
                Rate this Spot
            </h3>

            {/* Error */}
            <AnimatePresence>
                {error && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        style={{
                            padding: '10px 14px',
                            borderRadius: '8px',
                            backgroundColor: 'rgba(239, 68, 68, 0.08)',
                            border: '1px solid rgba(239, 68, 68, 0.18)',
                            color: '#f87171',
                            fontSize: '0.825rem',
                            marginBottom: '16px',
                            overflow: 'hidden',
                        }}
                    >
                        {error}
                    </motion.div>
                )}
            </AnimatePresence>

            <form onSubmit={handleSubmit}>
                {/* Rating rows — flat list items with hairline borders */}
                <div>
                    {CATEGORIES.map((cat, idx) => (
                        <div
                            key={cat.key}
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '14px 0',
                                borderBottom: idx < CATEGORIES.length - 1
                                    ? '1px solid var(--border-color)'
                                    : 'none',
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <span style={{
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    width: '32px', height: '32px', borderRadius: '50%',
                                    backgroundColor: 'var(--bg-secondary)',
                                    color: ratings[cat.key] > 0 ? '#10b981' : 'var(--text-secondary)',
                                    transition: 'color 0.2s',
                                    flexShrink: 0,
                                }}>
                                    {cat.icon}
                                </span>
                                <span style={{
                                    color: 'var(--text-primary)',
                                    fontWeight: '500',
                                    fontSize: '0.875rem',
                                }}>
                                    {cat.label}
                                </span>
                            </div>
                            <StarRating
                                value={ratings[cat.key]}
                                onChange={(val) => handleRatingChange(cat.key, val)}
                            />
                        </div>
                    ))}
                </div>

                {/* Textarea */}
                <div style={{ marginTop: '20px' }}>
                    <label style={{
                        display: 'block',
                        color: 'var(--text-secondary)',
                        fontSize: '0.75rem',
                        fontWeight: '500',
                        marginBottom: '8px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                    }}>
                        How is the vibe?
                    </label>
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value.slice(0, 500))}
                        placeholder="Quiet corners, good lighting, crowded during finals week..."
                        rows={4}
                        style={{
                            width: '100%',
                            padding: '12px 14px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-secondary)',
                            color: 'var(--text-primary)',
                            fontSize: '16px', // 16px prevents iOS Safari auto-zoom trap
                            lineHeight: '1.6',
                            resize: 'none',
                            boxSizing: 'border-box',
                            outline: 'none',
                            transition: 'border-color 0.2s, box-shadow 0.2s',
                        }}
                        onFocus={(e) => {
                            e.target.style.borderColor = '#10b981';
                            e.target.style.boxShadow = '0 0 0 2px rgba(16, 185, 129, 0.2)';
                        }}
                        onBlur={(e) => {
                            e.target.style.borderColor = '';
                            e.target.style.boxShadow = 'none';
                        }}
                    />
                    <div style={{
                        textAlign: 'right',
                        color: 'var(--text-secondary)',
                        fontSize: '0.7rem',
                        marginTop: '6px',
                    }}>
                        {text.length}/500
                    </div>
                </div>

                {/* Actions — right-aligned */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '10px',
                    marginTop: '16px',
                }}>
                    <button
                        type="button"
                        onClick={() => {
                            clearForm();
                            if (onCancel) onCancel();
                        }}
                        disabled={submitting}
                        style={{
                            padding: '10px 20px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: 'transparent',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                            fontWeight: '500',
                            fontSize: '0.875rem',
                            transition: 'color 0.15s, background-color 0.15s',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.color = 'var(--text-primary)';
                            e.currentTarget.style.backgroundColor = 'var(--bg-secondary)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.color = 'var(--text-secondary)';
                            e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={submitting || completedCount < 4}
                        style={{
                            padding: '8px 18px',
                            borderRadius: '20px',
                            border: 'none',
                            backgroundColor: CHECK_IN_GREEN,
                            color: '#fff',
                            fontWeight: 'bold',
                            fontSize: '0.9rem',
                            boxShadow: CHECK_IN_SHADOW,
                            opacity: (submitting || completedCount < 4) ? 0.45 : 1,
                            cursor: (submitting || completedCount < 4) ? 'not-allowed' : 'pointer',
                            transition: 'background-color 0.15s, box-shadow 0.15s, opacity 0.2s',
                        }}
                        onMouseEnter={(e) => {
                            if (completedCount >= 4 && !submitting) {
                                e.currentTarget.style.backgroundColor = CHECK_IN_GREEN_HOVER;
                                e.currentTarget.style.boxShadow = '0 2px 10px rgba(34, 197, 94, 0.32)';
                            }
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = CHECK_IN_GREEN;
                            e.currentTarget.style.boxShadow = CHECK_IN_SHADOW;
                        }}
                    >
                        {submitting ? 'Submitting\u2026' : 'Post Review'}
                    </button>
                </div>
            </form>
        </div>
    );
}