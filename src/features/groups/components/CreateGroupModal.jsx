// src/components/CreateGroupModal.jsx
import { useState } from 'react';
import { useTheme } from '../../../ThemeContext';

export default function CreateGroupModal({ onClose, onSubmit }) {
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    const [formData, setFormData] = useState({
        name: '',
        subject: '',
        topic: '',
        description: '',
        session_time: '',
        max_members: 20,
        access_type: 'public',
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        if (!formData.name.trim() || !formData.subject.trim()) {
            setError('Group name and subject are required.');
            return;
        }

        // Validate session time is not in the past
        if (formData.session_time) {
            const sessionDate = new Date(formData.session_time);
            if (sessionDate < new Date()) {
                setError('Session time cannot be in the past.');
                return;
            }
        }

        setSubmitting(true);
        const result = await onSubmit(formData);
        setSubmitting(false);

        if (result.success) {
            onClose();
        } else {
            setError(result.error || 'Failed to create group.');
        }
    };

    const overlayStyle = {
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 5000, padding: '20px',
    };

    const modalStyle = {
        background: isDark ? '#1e1e2e' : '#ffffff',
        borderRadius: '20px',
        padding: '28px',
        width: '100%',
        maxWidth: '460px',
        maxHeight: '85vh',
        overflowY: 'auto',
        boxShadow: '0 24px 80px rgba(0,0,0,0.3)',
        border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.06)',
    };

    const inputStyle = {
        width: '100%',
        padding: '12px 14px',
        borderRadius: '10px',
        border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
        background: isDark ? '#0f172a' : '#f8fafc',
        color: isDark ? '#f1f5f9' : '#1e293b',
        fontSize: '14px',
        outline: 'none',
        boxSizing: 'border-box',
        transition: 'border-color 0.2s ease',
    };

    const labelStyle = {
        display: 'block',
        fontSize: '13px',
        fontWeight: '600',
        color: isDark ? '#94a3b8' : '#64748b',
        marginBottom: '6px',
    };

    return (
        <div style={overlayStyle} onClick={onClose}>
            <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <h2 style={{
                        margin: 0, fontSize: '22px', fontWeight: '700',
                        color: isDark ? '#f1f5f9' : '#1e293b',
                    }}>
                        Create Study Group
                    </h2>
                    <button onClick={onClose} style={{
                        background: 'none', border: 'none', fontSize: '24px',
                        color: isDark ? '#94a3b8' : '#64748b', cursor: 'pointer',
                    }}>✕</button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {/* Group Name */}
                        <div>
                            <label style={labelStyle}>Group Name *</label>
                            <input
                                style={inputStyle}
                                placeholder="e.g., Calc II Final Review"
                                value={formData.name}
                                onChange={(e) => handleChange('name', e.target.value)}
                                required
                            />
                        </div>

                        {/* Subject */}
                        <div>
                            <label style={labelStyle}>Subject *</label>
                            <input
                                style={inputStyle}
                                placeholder="e.g., Mathematics"
                                value={formData.subject}
                                onChange={(e) => handleChange('subject', e.target.value)}
                                required
                            />
                        </div>

                        {/* Topic */}
                        <div>
                            <label style={labelStyle}>Topic (optional)</label>
                            <input
                                style={inputStyle}
                                placeholder="e.g., Integrals & Series"
                                value={formData.topic}
                                onChange={(e) => handleChange('topic', e.target.value)}
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label style={labelStyle}>Description (optional)</label>
                            <textarea
                                style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }}
                                placeholder="What will this study session cover?"
                                value={formData.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                            />
                        </div>

                        {/* Session Time */}
                        <div>
                            <label style={labelStyle}>Session Time (optional)</label>
                            <input
                                type="datetime-local"
                                style={inputStyle}
                                value={formData.session_time}
                                onChange={(e) => handleChange('session_time', e.target.value)}
                            />
                        </div>

                        {/* Max Members + Access Type row */}
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <div style={{ flex: 1 }}>
                                <label style={labelStyle}>Max Members</label>
                                <input
                                    type="number"
                                    min="2"
                                    max="100"
                                    style={inputStyle}
                                    value={formData.max_members}
                                    onChange={(e) => handleChange('max_members', parseInt(e.target.value) || 20)}
                                />
                            </div>
                            <div style={{ flex: 1 }}>
                                <label style={labelStyle}>Access</label>
                                <select
                                    style={inputStyle}
                                    value={formData.access_type}
                                    onChange={(e) => handleChange('access_type', e.target.value)}
                                >
                                    <option value="public">🌐 Public</option>
                                    <option value="private">🔒 Private</option>
                                </select>
                            </div>
                        </div>

                        {formData.access_type === 'private' && (
                            <p style={{
                                margin: 0, fontSize: '12px',
                                color: isDark ? '#60a5fa' : '#3b82f6',
                                padding: '8px 12px',
                                background: isDark ? 'rgba(59,130,246,0.1)' : 'rgba(59,130,246,0.06)',
                                borderRadius: '8px',
                            }}>
                                🔑 An invite code will be generated automatically when the group is created.
                            </p>
                        )}

                        {/* Error */}
                        {error && (
                            <p style={{
                                margin: 0, fontSize: '13px', color: '#ef4444',
                                padding: '8px 12px', background: 'rgba(239,68,68,0.1)',
                                borderRadius: '8px',
                            }}>
                                {error}
                            </p>
                        )}

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={submitting}
                            style={{
                                width: '100%',
                                padding: '14px',
                                borderRadius: '12px',
                                border: 'none',
                                fontWeight: '700',
                                fontSize: '15px',
                                cursor: submitting ? 'not-allowed' : 'pointer',
                                background: submitting
                                    ? (isDark ? '#334155' : '#cbd5e1')
                                    : 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                                color: '#ffffff',
                                transition: 'all 0.2s ease',
                            }}
                        >
                            {submitting ? 'Creating…' : 'Create Group'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
