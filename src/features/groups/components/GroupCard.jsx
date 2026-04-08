import { Users, Calendar, Lock } from 'lucide-react';

export default function GroupCard({ group, onJoin, onOpen, isMember = false }) {
    const memberCount = group.member_count || 0;
    const maxMembers = group.max_members || 20;
    const isFull = memberCount >= maxMembers;

    const sessionDate = group.session_time
        ? new Date(group.session_time).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
          })
        : null;

    const statusClass =
        group.status === 'active' ? 'group-card__status--active' : 'group-card__status--idle';

    return (
        <div
            className={`group-card ${isMember ? 'group-card--clickable' : ''}`}
            onClick={() => isMember && onOpen?.(group.id)}
            style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
        >
            <span
                className={`group-card__status ${statusClass}`}
                aria-label={group.status === 'active' ? 'Session active' : 'Session idle'}
            />

            <div style={{ flexGrow: 1 }}>
                <div className="group-card__badge">{group.subject}</div>

                <h3 className="group-card__title">{group.name}</h3>

                {group.topic && <p className="group-card__topic">{group.topic}</p>}

                <div className="group-card__meta">
                    <span className="group-card__meta-item">
                        <Users size={14} strokeWidth={2} aria-hidden />
                        {memberCount}/{maxMembers}
                    </span>
                    {sessionDate && (
                        <span className="group-card__meta-item">
                            <Calendar size={14} strokeWidth={2} aria-hidden />
                            {sessionDate}
                        </span>
                    )}
                    {group.access_type === 'private' && (
                        <span className="group-card__meta-item group-card__meta-item--private">
                            <Lock size={12} strokeWidth={2} aria-hidden />
                            Private
                        </span>
                    )}
                </div>
            </div>

            {!isMember && (
                <button
                    type="button"
                    className="group-card__join"
                    onClick={(e) => {
                        e.stopPropagation();
                        onJoin?.(group.id);
                    }}
                    disabled={isFull}
                    style={{ marginTop: '14px' }}
                >
                    {isFull ? 'Group full' : 'Join group'}
                </button>
            )}
        </div>
    );
}
