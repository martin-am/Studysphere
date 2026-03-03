// src/components/JoinGroupModal.jsx
import { useState } from 'react';
import { useTheme } from '../../../ThemeContext';

export default function JoinGroupModal({ onClose, onJoinByCode }) {
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    const [code, setCode] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        if (!code.trim()) {
            setError('Please enter an invite code.');
            return;
        }

        setSubmitting(true);
        const result = await onJoinByCode(code.trim());
        setSubmitting(false);

        if (result.success) {
            if (result.pending) {
                setSuccessMessage('Join request sent! You will be added once an admin approves it.');
            } else {
                onClose();
            }
        } else {
            setError(result.error || 'Failed to join group.');
        }
    };

    return (
        <div
            style={{
                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                zIndex: 5000, padding: '20px',
            }}
            onClick={onClose}
        >
            <div
                style={{
                    background: isDark ? '#1e1e2e' : '#ffffff',
                    borderRadius: '20px',
                    padding: '28px',
                    width: '100%',
                    maxWidth: '400px',
                    boxShadow: '0 24px 80px rgba(0,0,0,0.3)',
                    border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.06)',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h2 style={{
                        margin: 0, fontSize: '20px', fontWeight: '700',
                        color: isDark ? '#f1f5f9' : '#1e293b',
                    }}>
                        Join with Invite Code
                    </h2>
                    <button onClick={onClose} style={{
                        background: 'none', border: 'none', fontSize: '24px',
                        color: isDark ? '#94a3b8' : '#64748b', cursor: 'pointer',
                    }}>✕</button>
                </div>

                <p style={{
                    margin: '0 0 16px 0', fontSize: '13px',
                    color: isDark ? '#94a3b8' : '#64748b', lineHeight: 1.5,
                }}>
                    Enter the invite code shared by the group creator to join a private study group.
                </p>

                <form onSubmit={handleSubmit}>
                    <input
                        style={{
                            width: '100%',
                            padding: '14px 16px',
                            borderRadius: '12px',
                            border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
                            background: isDark ? '#0f172a' : '#f8fafc',
                            color: isDark ? '#f1f5f9' : '#1e293b',
                            fontSize: '18px',
                            fontWeight: '600',
                            textAlign: 'center',
                            letterSpacing: '4px',
                            textTransform: 'lowercase',
                            outline: 'none',
                            boxSizing: 'border-box',
                            marginBottom: '12px',
                        }}
                        placeholder="enter code"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        maxLength={8}
                        autoFocus
                    />

                    {error && (
                        <p style={{
                            margin: '0 0 12px 0', fontSize: '13px', color: '#ef4444',
                            padding: '8px 12px', background: 'rgba(239,68,68,0.1)',
                            borderRadius: '8px',
                        }}>
                            {error}
                        </p>
                    )}

                    {successMessage && (
                        <p style={{
                            margin: '0 0 12px 0', fontSize: '13px', color: '#22c55e',
                            padding: '8px 12px', background: 'rgba(34,197,94,0.1)',
                            borderRadius: '8px',
                        }}>
                            {successMessage}
                        </p>
                    )}

                    <button
                        type={successMessage ? "button" : "submit"}
                        onClick={successMessage ? onClose : undefined}
                        disabled={submitting}
                        style={{
                            width: '100%',
                            padding: '14px',
                            borderRadius: '12px',
                            border: 'none',
                            fontWeight: '700',
                            fontSize: '15px',
                            cursor: submitting ? 'not-allowed' : 'pointer',
                            background: successMessage
                                ? (isDark ? '#334155' : '#e2e8f0')
                                : (submitting
                                    ? (isDark ? '#334155' : '#cbd5e1')
                                    : 'linear-gradient(135deg, #3b82f6, #6366f1)'),
                            color: successMessage
                                ? (isDark ? '#f1f5f9' : '#1e293b')
                                : '#ffffff',
                            transition: 'all 0.2s ease',
                        }}
                    >
                        {successMessage ? 'Close' : (submitting ? 'Joining…' : 'Join Group')}
                    </button>
                </form>
            </div>
        </div>
    );
}
