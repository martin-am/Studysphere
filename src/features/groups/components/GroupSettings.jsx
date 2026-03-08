// src/components/GroupSettings.jsx
import { useState, useEffect } from 'react';
import { useTheme } from '../../../ThemeContext';
import { getPendingRequests, approveRequest, rejectRequest } from '../services/groupService';

export default function GroupSettings({ group, isCreator, isAdmin, onLeave, onDissolve }) {
    const { theme } = useTheme();
    const isDark = theme === 'dark';
    const [confirmDissolve, setConfirmDissolve] = useState(false);
    const [copied, setCopied] = useState(false);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [loadingRequests, setLoadingRequests] = useState(false);

    useEffect(() => {
        if (isCreator || isAdmin) {
            setLoadingRequests(true);
            getPendingRequests(group.id)
                .then(reqs => setPendingRequests(reqs))
                .catch(err => console.error(err))
                .finally(() => setLoadingRequests(false));
        }
    }, [group.id, isCreator, isAdmin]);

    const handleApprove = async (userId) => {
        await approveRequest(group.id, userId);
        setPendingRequests(prev => prev.filter(r => r.user_id !== userId));
    };

    const handleReject = async (userId) => {
        await rejectRequest(group.id, userId);
        setPendingRequests(prev => prev.filter(r => r.user_id !== userId));
    };

    const handleCopyCode = () => {
        if (group.invite_code) {
            navigator.clipboard.writeText(group.invite_code).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            });
        }
    };

    const handleDissolve = () => {
        if (confirmDissolve) {
            onDissolve?.(group.id);
        } else {
            setConfirmDissolve(true);
            setTimeout(() => setConfirmDissolve(false), 5000);
        }
    };

    return (
        <div className="group-settings">
            {/* Group Info */}
            <div className="group-settings-section">
                <div className="group-settings-label">Group Name</div>
                <div className="group-settings-value">{group.name}</div>
            </div>

            <div className="group-settings-section">
                <div className="group-settings-label">Subject</div>
                <div className="group-settings-value">{group.subject}</div>
            </div>

            {group.topic && (
                <div className="group-settings-section">
                    <div className="group-settings-label">Topic</div>
                    <div className="group-settings-value">{group.topic}</div>
                </div>
            )}

            {group.session_time && (
                <div className="group-settings-section">
                    <div className="group-settings-label">Session Time</div>
                    <div className="group-settings-value">
                        {new Date(group.session_time).toLocaleString('en-US', {
                            weekday: 'short', month: 'short', day: 'numeric',
                            hour: 'numeric', minute: '2-digit',
                        })}
                    </div>
                </div>
            )}

            <div className="group-settings-section">
                <div className="group-settings-label">Access Type</div>
                <div className="group-settings-value">
                    {group.access_type === 'private' ? '🔒 Private' : '🌐 Public'}
                </div>
            </div>

            {/* Invite Code (private groups) */}
            {group.access_type === 'private' && group.invite_code && (
                <div className="group-settings-section">
                    <div className="group-settings-label">Invite Code</div>
                    <div
                        className="group-settings-code"
                        onClick={handleCopyCode}
                        title="Click to copy"
                    >
                        {group.invite_code}
                    </div>
                    <div style={{
                        fontSize: '11px', textAlign: 'center',
                        color: copied ? '#22c55e' : (isDark ? '#64748b' : '#94a3b8'),
                        transition: 'color 0.2s ease',
                    }}>
                        {copied ? '✓ Copied!' : 'Click to copy'}
                    </div>
                </div>
            )}

            {/* Pending Requests */}
            {(isCreator || isAdmin) && (
                <div className="group-settings-section" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                    <div className="group-settings-label" style={{ marginBottom: '8px' }}>Pending Requests</div>
                    {loadingRequests ? (
                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Loading...</div>
                    ) : pendingRequests.length === 0 ? (
                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>No pending requests.</div>
                    ) : (
                        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {pendingRequests.map(req => (
                                <div key={req.user_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-secondary)', padding: '8px 12px', borderRadius: '8px' }}>
                                    <span style={{ fontSize: '13px', fontWeight: '500' }}>{req.user_id.slice(0, 8)}...</span>
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                        <button onClick={() => handleApprove(req.user_id)} style={{ padding: '4px 8px', fontSize: '12px', background: '#22c55e', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Approve</button>
                                        <button onClick={() => handleReject(req.user_id)} style={{ padding: '4px 8px', fontSize: '12px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Reject</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Danger Zone */}
            <div style={{
                borderTop: '1px solid var(--border-color)',
                paddingTop: '16px', marginTop: '8px',
            }}>
                {isCreator ? (
                    <button
                        className="group-settings-danger-btn"
                        onClick={handleDissolve}
                        style={{ width: '100%' }}
                    >
                        {confirmDissolve ? 'Tap again to confirm' : 'Dissolve Group'}
                    </button>
                ) : (
                    <button
                        className="group-settings-danger-btn"
                        onClick={() => onLeave?.(group.id)}
                        style={{ width: '100%' }}
                    >
                        Leave Group
                    </button>
                )}
            </div>
        </div>
    );
}
