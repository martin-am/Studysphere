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
                border: '1px dashed var(--border-color)',
                backgroundColor: 'var(--bg-primary)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: '24px',
                gap: '16px',
                textAlign: 'center',
                transition: 'border-color 0.2s, background-color 0.2s, box-shadow 0.2s'
            }}
            className="recommend-spot-card"
        >
            <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '20px',
                background: 'rgba(12, 35, 64, 0.08)',
                border: '1px solid rgba(12, 35, 64, 0.16)',
                color: '#0c2340',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(12, 35, 64, 0.14)'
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
        </motion.div>
    );
};

export default RecommendSpotCard;
