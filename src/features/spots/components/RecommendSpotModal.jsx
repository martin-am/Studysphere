import { useState } from 'react';
import { supabase } from '../../../supabaseClient';
import { useNotifications } from '../../../features/profile/hooks/useNotifications'; // For toast
import AmenityIcon from '../../../features/spots/components/AmenityIcon';
import './RecommendSpotModal.css';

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

            showToast("Recommendation sent. We'll review it soon.", "info");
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
                    <div className="recommend-modal-header-left">
                        <div className="recommend-modal-icon" aria-hidden>
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" style={{ width: '20px', height: '20px' }}>
                                <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25ZM12.75 9a.75.75 0 0 0-1.5 0v2.25H9a.75.75 0 0 0 0 1.5h2.25V15a.75.75 0 0 0 1.5 0v-2.25H15a.75.75 0 0 0 0-1.5h-2.25V9Z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <h2 className="recommend-modal-title">Recommend a Spot</h2>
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

                <form onSubmit={handleSubmit} className="recommend-form">
                    <div className="recommend-form-group">
                        <label className="recommend-label">Spot Name <span className="recommend-required">*</span></label>
                        <input
                            name="spotName"
                            value={formData.spotName}
                            onChange={handleChange}
                            placeholder="e.g., quiet corner 2nd floor"
                            className="recommend-input"
                            required
                        />
                    </div>

                    <div className="recommend-form-group">
                        <label className="recommend-label">Building Name</label>
                        <input
                            name="buildingName"
                            value={formData.buildingName}
                            onChange={handleChange}
                            placeholder="e.g., Homer Babbidge"
                            className="recommend-input"
                        />
                    </div>

                    <div className="recommend-form-group">
                        <label className="recommend-label">Description / Why is it good?</label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Has comfortable chairs, great view, hidden gem..."
                            className="recommend-input recommend-textarea"
                        />
                    </div>

                    <div className="recommend-rating-grid">
                        <div className="recommend-form-group">
                            <label className="recommend-label">WiFi Strength</label>
                            <AmenityRating
                                rating={formData.wifiRating}
                                onChange={(val) => handleRatingChange('wifiRating', val)}
                                icon="wifi"
                            />
                        </div>
                        <div className="recommend-form-group">
                            <label className="recommend-label">Outlet Access</label>
                            <AmenityRating
                                rating={formData.outletRating}
                                onChange={(val) => handleRatingChange('outletRating', val)}
                                icon="outlets"
                            />
                        </div>
                    </div>

                    <div className="recommend-actions">
                        <button
                            type="button"
                            className="recommend-btn recommend-btn-secondary"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="recommend-btn recommend-btn-primary"
                        >
                            {loading ? 'Submitting...' : 'Submit Recommendation'}
                        </button>
                    </div>
                </form>
            </div>
        </>
    );
};

const AmenityRating = ({ rating, onChange, icon = "wifi" }) => {
    return (
        <div className="recommend-rating-row">
            {[1, 2, 3, 4, 5].map((val) => (
                <button
                    key={val}
                    type="button"
                    onClick={() => onChange(val)}
                    className={`recommend-rating-btn ${val <= rating ? 'active' : ''}`}
                    aria-label={`${icon} rating ${val}`}
                >
                    <AmenityIcon
                        type={icon}
                        size={22}
                        style={{ strokeWidth: 2 }}
                    />
                </button>
            ))}
            <span className="recommend-rating-value">{rating}/5</span>
        </div>
    );
};

export default RecommendSpotModal;
