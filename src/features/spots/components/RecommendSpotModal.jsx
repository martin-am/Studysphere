import { useState } from 'react';
import { supabase } from '../../../supabaseClient';
import { useNotifications } from '../../../features/profile/hooks/useNotifications'; // For toast
import AmenityIcon from '../../../features/spots/components/AmenityIcon';

const RecommendSpotModal = ({ isOpen, onClose }) => {
    const { showToast } = useNotifications();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        spotName: '',
        buildingName: '',
        description: '',
        wifiRating: 3,
        outletRating: 3
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleRatingChange = (name, value) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.spotName.trim()) {
            showToast("Please enter a spot name.", "error");
            return;
        }

        setLoading(true);

        try {
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                showToast("You must be signed in to recommend a spot.", "error");
                setLoading(false);
                return;
            }

            const { error } = await supabase
                .from('spot_recommendations')
                .insert({
                    user_id: user.id,
                    spot_name: formData.spotName,
                    building_name: formData.buildingName,
                    description: formData.description,
                    wifi_rating: parseInt(formData.wifiRating),
                    outlet_rating: parseInt(formData.outletRating),
                    status: 'pending'
                });

            if (error) throw error;

            showToast("Recommendation submitted! We'll review it soon.", "success");
            onClose();
            // Reset form
            setFormData({
                spotName: '',
                buildingName: '',
                description: '',
                wifiRating: 3,
                outletRating: 3
            });
        } catch (error) {
            console.error("Error submitting recommendation:", error);
            showToast("Failed to submit. Please try again.", "error");
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <>
            <div className="recommend-modal-backdrop" onClick={onClose} />
            <div className="recommend-modal">
                <div className="recommend-modal-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{
                            width: '32px', height: '32px',
                            background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                            borderRadius: '8px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: 'white'
                        }}>
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" style={{ width: '20px', height: '20px' }}>
                                <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25ZM12.75 9a.75.75 0 0 0-1.5 0v2.25H9a.75.75 0 0 0 0 1.5h2.25V15a.75.75 0 0 0 1.5 0v-2.25H15a.75.75 0 0 0 0-1.5h-2.25V9Z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', margin: 0, color: 'var(--text-primary)' }}>Recommend a Spot</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="recommend-close-btn"
                        aria-label="Close modal"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: '24px', height: '24px' }}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div>
                        <label style={labelStyle}>Spot Name <span style={{ color: '#ef4444' }}>*</span></label>
                        <input
                            name="spotName"
                            value={formData.spotName}
                            onChange={handleChange}
                            placeholder="e.g., quiet corner 2nd floor"
                            style={inputStyle}
                            required
                        />
                    </div>

                    <div>
                        <label style={labelStyle}>Building Name</label>
                        <input
                            name="buildingName"
                            value={formData.buildingName}
                            onChange={handleChange}
                            placeholder="e.g., Homer Babbidge"
                            style={inputStyle}
                        />
                    </div>

                    <div>
                        <label style={labelStyle}>Description / Why is it good?</label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Has comfortable chairs, great view, hidden gem..."
                            style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }}
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '16px' }}>
                        <div style={{ flex: 1 }}>
                            <label style={labelStyle}>Wifi Strength</label>
                            <StarRating
                                rating={formData.wifiRating}
                                onChange={(val) => handleRatingChange('wifiRating', val)}
                            />
                        </div>
                        <div style={{ flex: 1 }}>
                            <label style={labelStyle}>Outlet Access</label>
                            <StarRating
                                rating={formData.outletRating}
                                onChange={(val) => handleRatingChange('outletRating', val)}
                                icon="plug"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            marginTop: '8px',
                            padding: '12px',
                            borderRadius: '12px',
                            border: 'none',
                            background: loading ? 'var(--text-secondary)' : 'var(--primary-color, #2563eb)',
                            color: 'white',
                            fontWeight: '600',
                            fontSize: '1rem',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            transition: 'opacity 0.2s',
                            opacity: loading ? 0.7 : 1
                        }}
                    >
                        {loading ? 'Submitting...' : 'Submit Recommendation'}
                    </button>
                </form>
            </div>

            <style>{`
                .recommend-modal-backdrop {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.5);
                    z-index: 9998;
                    backdrop-filter: blur(2px);
                    animation: fadeIn 0.2s ease-out;
                }

                .recommend-modal {
                    position: fixed;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    width: 90%;
                    max-width: 500px;
                    max-height: 90vh;
                    overflow-y: auto;
                    background: var(--bg-secondary);
                    border: 1px solid var(--border-color);
                    border-radius: 20px;
                    padding: 24px;
                    z-index: 9999;
                    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
                    animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                }

                .recommend-modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 24px;
                }

                .recommend-close-btn {
                    background: var(--bg-primary);
                    border: 1px solid var(--border-color);
                    color: var(--text-secondary);
                    cursor: pointer;
                    padding: 8px;
                    border-radius: 50%; /* Circular button for better mobile touch target */
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.2s;
                }
                
                .recommend-close-btn:hover {
                    background: var(--border-color);
                    color: var(--text-primary);
                }

                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }

                @keyframes popIn {
                    from { 
                        opacity: 0;
                        transform: translate(-50%, -45%) scale(0.95);
                    }
                    to { 
                        opacity: 1;
                        transform: translate(-50%, -50%) scale(1);
                    }
                }
                
                /* Responsive adjustment ensuring centering persists */
                @media (max-width: 600px) {
                    .recommend-modal {
                        width: 95%;
                        padding: 20px;
                    }
                }
            `}</style>
        </>
    );
};

const StarRating = ({ rating, onChange, icon = "wifi" }) => {
    return (
        <div style={{ display: 'flex', gap: '4px' }}>
            {[1, 2, 3, 4, 5].map((val) => (
                <button
                    key={val}
                    type="button"
                    onClick={() => onChange(val)}
                    style={{
                        background: 'none',
                        border: 'none',
                        padding: '4px',
                        cursor: 'pointer',
                        transition: 'transform 0.1s'
                    }}
                >
                    <AmenityIcon
                        type={icon}
                        size={24}
                        style={{
                            fill: val <= rating ? '#eab308' : 'none', // Filled if active
                            stroke: val <= rating ? '#eab308' : 'var(--text-secondary)', // Gold if active, visible gray if inactive
                            strokeOpacity: val <= rating ? 1 : 0.5, // Lower opacity for inactive to look "empty" but visible
                            strokeWidth: 2
                        }}
                    />
                </button>
            ))}
        </div>
    );
};

const labelStyle = {
    display: 'block',
    marginBottom: '6px',
    fontSize: '0.9rem',
    fontWeight: '600',
    color: 'var(--text-primary)'
};

const inputStyle = {
    width: '100%',
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-secondary)',
    color: 'var(--text-primary)',
    fontSize: '1rem',
    outline: 'none'
};

export default RecommendSpotModal;
