import { motion } from 'framer-motion';

const RecommendSpotCard = ({ onClick }) => {
    return (
        <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClick}
            style={{
                height: '100%',
                borderRadius: '16px',
                border: '2px dashed var(--border-color)',
                backgroundColor: 'rgba(var(--bg-secondary-rgb), 0.3)', // Slightly transparent
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: '24px',
                gap: '16px',
                textAlign: 'center',
                transition: 'border-color 0.2s, background-color 0.2s'
            }}
            className="recommend-spot-card"
        >
            <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '20px',
                background: 'linear-gradient(135deg, #e0e7ff 0%, #ede9fe 100%)',
                color: '#6366f1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.15)'
            }}>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" style={{ width: '32px', height: '32px' }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
            </div>

            <div>
                <h3 style={{
                    fontSize: '1.1rem',
                    fontWeight: '700',
                    color: 'var(--text-primary)',
                    marginBottom: '4px'
                }}>
                    Recommend a Spot
                </h3>
                <p style={{
                    fontSize: '0.9rem',
                    color: 'var(--text-secondary)',
                    lineHeight: '1.4'
                }}>
                    Know a hidden gem? <br /> Tell us about it!
                </p>
            </div>

            <style>{`
                .recommend-spot-card:hover {
                    border-color: #6366f1 !important;
                    background-color: rgba(99, 102, 241, 0.05) !important;
                }
                html.dark-mode .recommend-spot-card div:first-child {
                    background: linear-gradient(135deg, #312e81 0%, #4c1d95 100%) !important;
                    color: #a5b4fc !important;
                }
                .recommend-spot-card {
                    min-height: 280px;
                }
            `}</style>
        </motion.div>
    );
};

export default RecommendSpotCard;
