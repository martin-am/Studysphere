import { useState, useEffect } from 'react';
import { Check, Copy, Globe, Lock, ShieldCheck, ShieldX } from 'lucide-react';
import { supabase } from '../../../supabaseClient';
import { getPendingRequests, approveRequest, rejectRequest } from '../services/groupService';
import { getGroupDisplayName } from '../utils/displayNames';

export default function GroupSettings({ group, isCreator, isAdmin, onLeave, onDissolve }) {
    const [confirmDissolve, setConfirmDissolve] = useState(false);
    const [copied, setCopied] = useState(false);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [requestDisplayNames, setRequestDisplayNames] = useState({});
    const [loadingRequests, setLoadingRequests] = useState(false);

    useEffect(() => {
        if (!(isCreator || isAdmin)) return;
        setLoadingRequests(true);
        getPendingRequests(group.id)
            .then((reqs) => setPendingRequests(reqs))
            .catch((err) => console.error(err))
            .finally(() => setLoadingRequests(false));
    }, [group.id, isCreator, isAdmin]);

    useEffect(() => {
        const fetchRequestProfiles = async () => {
            const userIds = pendingRequests.map((req) => req.user_id).filter(Boolean);
            if (userIds.length === 0) {
                setRequestDisplayNames({});
                return;
            }
            const { data: profiles, error } = await supabase
                .from('users')
                .select('user_id, display_name, is_anonymous')
                .in('user_id', userIds);
            if (error) {
                console.error('Error fetching request profiles:', error);
                return;
            }
            const map = {};
            for (const userId of userIds) {
                const profile = (profiles || []).find((p) => p.user_id === userId);
                map[userId] = getGroupDisplayName(profile, userId);
            }
            setRequestDisplayNames(map);
        };
        fetchRequestProfiles();
    }, [pendingRequests]);

    const handleApprove = async (userId) => {
        await approveRequest(group.id, userId);
        setPendingRequests((prev) => prev.filter((r) => r.user_id !== userId));
    };

    const handleReject = async (userId) => {
        await rejectRequest(group.id, userId);
        setPendingRequests((prev) => prev.filter((r) => r.user_id !== userId));
    };

    const handleCopyCode = () => {
        if (!group.invite_code) return;
        navigator.clipboard.writeText(group.invite_code).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    const handleDissolve = () => {
        if (confirmDissolve) {
            onDissolve?.(group.id);
            return;
        }
        setConfirmDissolve(true);
        setTimeout(() => setConfirmDissolve(false), 5000);
    };

    return (
        <div className="group-settings">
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
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                        })}
                    </div>
                </div>
            )}

            <div className="group-settings-section">
                <div className="group-settings-label">Access Type</div>
                <div className="group-settings-value group-settings-value--access">
                    {group.access_type === 'private' ? <Lock size={14} /> : <Globe size={14} />}
                    <span>{group.access_type === 'private' ? 'Private' : 'Public'}</span>
                </div>
            </div>

            {group.access_type === 'private' && group.invite_code && (
                <div className="group-settings-section">
                    <div className="group-settings-label">Invite Code</div>
                    <div className="group-settings-code" onClick={handleCopyCode} title="Click to copy">
                        {group.invite_code}
                    </div>
                    <div className="group-settings-copy-hint">
                        {copied ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copied ? 'Copied!' : 'Click to copy'}</span>
                    </div>
                </div>
            )}

            {(isCreator || isAdmin) && (
                <div className="group-settings-section">
                    <div className="group-settings-label">Pending Requests</div>
                    {loadingRequests ? (
                        <div className="group-settings-muted">Loading...</div>
                    ) : pendingRequests.length === 0 ? (
                        <div className="group-settings-muted">No pending requests.</div>
                    ) : (
                        <div className="group-settings-requests">
                            {pendingRequests.map((req) => (
                                <div key={req.user_id} className="group-settings-request-item">
                                    <span>{requestDisplayNames[req.user_id] || 'Member'}</span>
                                    <div className="group-settings-request-actions">
                                        <button
                                            className="group-settings-request-btn approve"
                                            onClick={() => handleApprove(req.user_id)}
                                            aria-label="Approve request"
                                        >
                                            <ShieldCheck size={14} />
                                        </button>
                                        <button
                                            className="group-settings-request-btn reject"
                                            onClick={() => handleReject(req.user_id)}
                                            aria-label="Reject request"
                                        >
                                            <ShieldX size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <div className="group-settings-danger-wrap">
                {isCreator ? (
                    <button className="group-settings-danger-btn" onClick={handleDissolve} style={{ width: '100%' }}>
                        {confirmDissolve ? 'Tap again to confirm' : 'Dissolve Group'}
                    </button>
                ) : (
                    <button className="group-settings-danger-btn" onClick={() => onLeave?.(group.id)} style={{ width: '100%' }}>
                        Leave Group
                    </button>
                )}
            </div>
        </div>
    );
}
