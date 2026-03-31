// src/components/MembersList.jsx
import { useState } from 'react';
import { Shield, ShieldOff, UserMinus, VolumeX } from 'lucide-react';
import ConfirmModal from '../../../components/ConfirmModal';
import { getInitialsFromName } from '../utils/displayNames';

export default function MembersList({ members, loading, currentUserId, isCreator, isAdmin, onRemove, onMute, onPromote, onDemote }) {
    const [memberToRemove, setMemberToRemove] = useState(null);

    if (loading) {
        return <div className="members-panel" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>Loading members…</div>;
    }

    return (
        <div className="members-panel">
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px', fontWeight: '600' }}>
                {members.length} member{members.length !== 1 ? 's' : ''}
            </div>

            {members.map(member => {
                const initial = getInitialsFromName(member.display_name || member.user_id);
                const isMe = member.user_id === currentUserId;
                const isMuted = member.status === 'muted';
                const memberName = member.display_name || member.user_id?.slice(0, 8) || 'Member';

                return (
                    <div key={member.id} className="member-item">
                        <div className="member-avatar">{initial}</div>
                        <div className="member-info">
                            <div className="member-name">
                                {memberName}
                                {isMe && <span style={{ fontSize: '11px', opacity: 0.6 }}> (you)</span>}
                            </div>
                            <div className="member-role">
                                {member.role}
                                {isMuted && ' · muted'}
                            </div>
                        </div>

                        {/* Creator / Admin controls */}
                        {(isCreator || isAdmin) && !isMe && member.role !== 'creator' && (
                            <div className="member-actions">
                                {isCreator && (
                                    <button
                                        className="member-action-btn member-action-btn--role"
                                        onClick={() => member.role === 'admin' ? onDemote?.(member.user_id) : onPromote?.(member.user_id)}
                                        title={member.role === 'admin' ? 'Demote to member' : 'Make admin'}
                                    >
                                        {member.role === 'admin' ? <ShieldOff size={14} /> : <Shield size={14} />}
                                    </button>
                                )}
                                <button
                                    className="member-action-btn"
                                    onClick={() => onMute?.(member.user_id)}
                                    title={isMuted ? 'Already muted' : 'Mute member'}
                                >
                                    <VolumeX size={14} />
                                </button>
                                <button
                                    className="member-action-btn danger"
                                    onClick={() => setMemberToRemove(member)}
                                    title="Remove member"
                                >
                                    <UserMinus size={14} />
                                </button>
                            </div>
                        )}
                    </div>
                );
            })}

            <ConfirmModal
                isOpen={!!memberToRemove}
                title="Remove Member"
                message={`Are you sure you want to remove ${memberToRemove?.display_name || memberToRemove?.user_id?.slice(0, 8)} from the group?`}
                confirmText="Remove"
                cancelText="Cancel"
                isDanger={true}
                onConfirm={() => {
                    if (memberToRemove?.user_id) {
                        onRemove?.(memberToRemove.user_id);
                    }
                }}
                onCancel={() => setMemberToRemove(null)}
            />
        </div>
    );
}
