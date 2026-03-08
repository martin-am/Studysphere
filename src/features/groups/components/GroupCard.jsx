// src/components/GroupCard.jsx
import { useTheme } from '../../../ThemeContext';
import { Users, Calendar } from 'lucide-react';

export default function GroupCard({ group, onJoin, onOpen, isMember = false }) {
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    const memberCount = group.member_count || 0;
    const maxMembers = group.max_members || 20;
    const isFull = memberCount >= maxMembers;

    const sessionDate = group.session_time
        ? new Date(group.session_time).toLocaleString('en-US', {
            month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
        })
        : null;

    const statusColor = group.status === 'active' ? '#22c55e' : '#94a3b8';

    return (
        <div
            onClick={() => isMember && onOpen?.(group.id)}
            style={{
                background: isDark
                    ? 'linear-gradient(135deg, rgba(30,30,40,0.95), rgba(40,40,55,0.9))'
                    : 'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(248,250,252,0.9))',
                borderRadius: '16px',
                padding: '20px',
                border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.06)',
                boxShadow: isDark
                    ? '0 4px 20px rgba(0,0,0,0.4)'
                    : '0 4px 20px rgba(0,0,0,0.06)',
                cursor: isMember ? 'pointer' : 'default',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                position: 'relative',
                overflow: 'hidden',
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = isDark
                    ? '0 8px 30px rgba(0,0,0,0.5)'
                    : '0 8px 30px rgba(0,0,0,0.1)';
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = isDark
                    ? '0 4px 20px rgba(0,0,0,0.4)'
                    : '0 4px 20px rgba(0,0,0,0.06)';
            }}
        >
            {/* Status dot */}
            <div style={{
                position: 'absolute', top: '16px', right: '16px',
                width: '8px', height: '8px', borderRadius: '50%',
                backgroundColor: statusColor,
                boxShadow: `0 0 8px ${statusColor} `,
            }} />

            {/* Subject badge */}
            <div style={{
                display: 'inline-block',
                padding: '4px 10px',
                borderRadius: '8px',
                fontSize: '11px',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                background: isDark ? 'rgba(96,165,250,0.15)' : 'rgba(59,130,246,0.1)',
                color: isDark ? '#93c5fd' : '#2563eb',
                marginBottom: '10px',
            }}>
                {group.subject}
            </div>

            {/* Group name */}
            <h3 style={{
                margin: '0 0 6px 0',
                fontSize: '17px',
                fontWeight: '700',
                color: isDark ? '#f1f5f9' : '#1e293b',
            }}>
                {group.name}
            </h3>

            {/* Topic */}
            {group.topic && (
                <p style={{
                    margin: '0 0 12px 0',
                    fontSize: '13px',
                    color: isDark ? '#94a3b8' : '#64748b',
                    lineHeight: 1.4,
                }}>
                    {group.topic}
                </p>
            )}

            {/* Meta row */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                fontSize: '12px',
                color: isDark ? '#94a3b8' : '#64748b',
                marginBottom: isMember ? '0' : '14px',
            }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Users size={14} /> {memberCount}/{maxMembers}</span>
                {sessionDate && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Calendar size={14} /> {sessionDate}</span>}
                {group.access_type === 'private' && <span>🔒 Private</span>}
            </div>

            {/* Join button (only for non-members) */}
            {!isMember && (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onJoin?.(group.id);
                    }}
                    disabled={isFull}
                    style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '10px',
                        border: 'none',
                        fontWeight: '600',
                        fontSize: '14px',
                        cursor: isFull ? 'not-allowed' : 'pointer',
                        background: isFull
                            ? (isDark ? '#334155' : '#e2e8f0')
                            : 'linear-gradient(135deg, #3b82f6, #6366f1)',
                        color: isFull ? (isDark ? '#64748b' : '#94a3b8') : '#ffffff',
                        transition: 'all 0.2s ease',
                    }}
                >
                    {isFull ? 'Group Full' : 'Join Group'}
                </button>
            )}
        </div>
    );
}
