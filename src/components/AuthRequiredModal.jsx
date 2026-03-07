import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import SignInModal from '../components/SignInModal';
import AmenityIcon from '../features/spots/components/AmenityIcon';

export default function AuthRequiredModal({ isOpen, onClose, message = "Sign in to use this feature" }) {
    const navigate = useNavigate();
    const [showSignIn, setShowSignIn] = React.useState(false);

    // If showing sign-in, render that instead (it has its own portal/overlay logic, 
    // but since we are inside a portal, we should just return it normally if it was self-contained,
    // but SignInModal DOES NOT have a portal. 
    // So we render it inside THIS portal, which is attached to document.body.
    if (showSignIn) {
        return createPortal(
            <SignInModal
                isOpen={true}
                onClose={() => setShowSignIn(false)}
                onSuccess={() => {
                    setShowSignIn(false);
                    onClose();
                }}
            />,
            document.body
        );
    }

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        backdropFilter: 'blur(8px)',
                        zIndex: 10001,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '20px' // Prevent edge touching on small screens
                    }}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
                        style={{
                            backgroundColor: 'var(--bg-secondary)',
                            borderRadius: '16px',
                            padding: '32px',
                            width: '100%',
                            maxWidth: '360px',
                            boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
                            textAlign: 'center',
                            border: '1px solid var(--border-color)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            position: 'relative' // Ensure z-index works if needed, but flex handles position
                        }}
                    >
                        <div style={{
                            marginBottom: '20px',
                            backgroundColor: 'rgba(255, 193, 7, 0.1)',
                            padding: '20px',
                            borderRadius: '50%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <AmenityIcon type="lock" size={40} style={{ stroke: '#ffc107', strokeWidth: 2 }} />
                        </div>
                        <h3 style={{ margin: '0 0 10px 0', fontSize: '1.4rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                            Account Required
                        </h3>
                        <p style={{ margin: '0 0 24px 0', color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: '1.5' }}>
                            {message}
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' }}>
                            <button
                                onClick={() => setShowSignIn(true)}
                                style={{
                                    padding: '14px',
                                    borderRadius: '12px',
                                    border: 'none',
                                    backgroundColor: '#007bff',
                                    color: 'white',
                                    fontWeight: '600',
                                    fontSize: '1rem',
                                    cursor: 'pointer',
                                    width: '100%',
                                    boxShadow: '0 4px 12px rgba(0, 123, 255, 0.2)'
                                }}
                            >
                                Sign In
                            </button>
                            <button
                                onClick={onClose}
                                style={{
                                    padding: '14px',
                                    borderRadius: '12px',
                                    border: '1px solid var(--border-color)',
                                    backgroundColor: 'transparent',
                                    color: 'var(--text-secondary)',
                                    fontWeight: '600',
                                    fontSize: '1rem',
                                    cursor: 'pointer',
                                    width: '100%'
                                }}
                            >
                                Not Now
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
