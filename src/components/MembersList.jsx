// src/components/MembersList.jsx

export default function MembersList({ members, loading, currentUserId, isCreator, onRemove, onMute }) {
    if (loading) {
        return <div className="members-panel" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>Loading members…</div>;
    }

    return (
        <div className="members-panel">
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px', fontWeight: '600' }}>
                {members.length} member{members.length !== 1 ? 's' : ''}
            </div>

            {members.map(member => {
                const initial = member.user_id?.slice(0, 2).toUpperCase() || '??';
                const isMe = member.user_id === currentUserId;
                const isMuted = member.status === 'muted';

                return (
                    <div key={member.id} className="member-item">
                        <div className="member-avatar">{initial}</div>
                        <div className="member-info">
                            <div className="member-name">
                                {member.user_id?.slice(0, 8)}
                                {isMe && <span style={{ fontSize: '11px', opacity: 0.6 }}> (you)</span>}
                            </div>
                            <div className="member-role">
                                {member.role}
                                {isMuted && ' · muted'}
                            </div>
                        </div>

                        {/* Creator controls */}
                        {isCreator && !isMe && member.role !== 'creator' && (
                            <div className="member-actions">
                                <button
                                    className="member-action-btn"
                                    onClick={() => onMute?.(member.user_id)}
                                    title={isMuted ? 'Already muted' : 'Mute member'}
                                >
                                    🔇
                                </button>
                                <button
                                    className="member-action-btn danger"
                                    onClick={() => onRemove?.(member.user_id)}
                                    title="Remove member"
                                >
                                    ✕
                                </button>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
