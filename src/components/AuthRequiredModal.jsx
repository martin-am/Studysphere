import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import SignInModal from '../components/SignInModal';
import '../features/feed/CreatePost.css'; // Standard auth-prompt styling

export default function AuthRequiredModal({ isOpen, onClose, onSuccess, message = "Sign in to use this feature" }) {
    const navigate = useNavigate();
    const [showSignIn, setShowSignIn] = React.useState(false);

    // If showing sign-in, render that instead
    if (showSignIn) {
        return createPortal(
            <SignInModal
                isOpen={true}
                onClose={() => setShowSignIn(false)}
                onSuccess={() => {
                    setShowSignIn(false);
                    if (onSuccess) onSuccess();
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
                        className="auth-prompt"
                        role="dialog"
                        aria-modal="true"
                        style={{ width: '100%', maxWidth: '360px', padding: '32px 28px' }}
                    >
                        <div className="auth-prompt__icon-wrap" aria-hidden="true">
                            <Lock size={26} strokeWidth={1.75} />
                        </div>
                        <div className="auth-prompt__body">
                            <h2 className="auth-prompt__heading">Account Required</h2>
                            <p className="auth-prompt__subtitle">
                                {message}
                            </p>
                            <div className="auth-prompt__actions">
                                <button
                                    type="button"
                                    className="auth-prompt__cta"
                                    onClick={() => setShowSignIn(true)}
                                >
                                    Sign in
                                </button>
                                <button
                                    type="button"
                                    className="auth-prompt__ghost"
                                    onClick={onClose}
                                >
                                    Not now
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}

