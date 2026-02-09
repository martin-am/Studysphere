// src/components/ReviewForm.jsx
import { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function ReviewForm({ floorId, buildingId, spotId, user, onReviewSubmitted, onCancel }) {
    const [ratings, setRatings] = useState({
        outlets: 0,
        temperature: 0,
        bathroom: 0,
        food: 0
    });
    const [text, setText] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const categories = [
        { key: 'outlets', label: 'Outlet Availability', icon: '🔌' },
        { key: 'temperature', label: 'Temperature Comfort', icon: '🌡️' },
        { key: 'bathroom', label: 'Bathroom Accessibility', icon: '🚻' },
        { key: 'food', label: 'Food/Drink Nearby', icon: '☕' }
    ];

    const handleRatingChange = (category, value) => {
        setRatings(prev => ({ ...prev, [category]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (Object.values(ratings).some(r => r === 0)) {
            setError("Please rate all categories.");
            return;
        }

        setSubmitting(true);

        try {
            // Embed spotId in text for filtering since we lack a schema column
            // In a real app, we'd add a 'spot_id' column
            const finalText = `[SpotID: ${spotId}]\n\n${text.trim()}`;

            const { data, error: submitError } = await supabase
                .from('reviews')
                .insert({
                    floor_id: floorId,
                    building_id: buildingId,
                    user_id: user?.id || null,
                    rating_outlets: ratings.outlets,
                    rating_temperature: ratings.temperature,
                    rating_bathroom: ratings.bathroom,
                    rating_food: ratings.food,
                    text: finalText
                })
                .select()
                .single();

            if (submitError) throw submitError;

            // Return the raw data plus semantic spotId for the UI to use
            onReviewSubmitted({ ...data, spotId });
        } catch (err) {
            console.error("Review submission error:", err);
            setError(err.message || "Failed to submit review.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px' }}>
            <h3 style={{ marginTop: 0, color: 'var(--text-primary)' }}>Rate this Spot</h3>

            {error && (
                <div style={{ color: '#dc3545', backgroundColor: '#f8d7da', padding: '10px', borderRadius: '6px', marginBottom: '15px' }}>
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '20px' }}>
                    {categories.map(cat => (
                        <div key={cat.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span>{cat.icon}</span> {cat.label}
                            </span>
                            <div style={{ display: 'flex', gap: '5px' }}>
                                {[1, 2, 3, 4, 5].map(star => (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() => handleRatingChange(cat.key, star)}
                                        style={{
                                            background: 'none',
                                            border: 'none',
                                            fontSize: '20px',
                                            cursor: 'pointer',
                                            color: star <= ratings[cat.key] ? '#ffc107' : 'var(--text-secondary)',
                                            transition: 'transform 0.1s'
                                        }}
                                        onMouseEnter={(e) => e.target.style.transform = 'scale(1.2)'}
                                        onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                                    >
                                        ★
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="How is the vibe? Quiet? Crowded?"
                    style={{
                        width: '100%',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-primary)',
                        color: 'var(--text-primary)',
                        minHeight: '80px',
                        marginBottom: '20px',
                        fontSize: '14px',
                        resize: 'vertical',
                        boxSizing: 'border-box'
                    }}
                />

                <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={submitting}
                        style={{
                            flex: 1,
                            padding: '12px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'transparent',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                            fontWeight: 600
                        }}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        style={{
                            flex: 1,
                            padding: '12px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: '#007bff',
                            color: 'white',
                            cursor: submitting ? 'not-allowed' : 'pointer',
                            fontWeight: 600,
                            opacity: submitting ? 0.7 : 1
                        }}
                    >
                        {submitting ? 'Submitting...' : 'Post Review'}
                    </button>
                </div>
            </form>
        </div>
    );
}

