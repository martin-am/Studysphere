import { useState } from 'react';
import { X, UsersRound, Globe, Lock, Key } from 'lucide-react';
import './CreateGroupModal.css';

export default function CreateGroupModal({ onClose, onSubmit }) {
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
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        if (!formData.name.trim() || !formData.subject.trim()) {
            setError('Group name and subject are required.');
            return;
        }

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

    return (
        <div
            className="create-group-modal__overlay"
            role="presentation"
            onClick={onClose}
        >
            <div
                className="create-group-modal__panel"
                role="dialog"
                aria-labelledby="create-group-modal-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="create-group-modal__header">
                    <div className="create-group-modal__icon-wrap" aria-hidden>
                        <UsersRound size={22} strokeWidth={1.75} />
                    </div>
                    <h2 id="create-group-modal-title" className="create-group-modal__title">
                        Create study group
                    </h2>
                    <button
                        type="button"
                        className="create-group-modal__close"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <X size={22} strokeWidth={2} />
                    </button>
                </div>

                <form className="create-group-modal__form" onSubmit={handleSubmit}>
                    <div className="create-group-modal__field">
                        <label className="create-group-modal__label" htmlFor="cg-name">
                            Group name *
                        </label>
                        <input
                            id="cg-name"
                            className="create-group-modal__input"
                            placeholder="e.g., Calc II Final Review"
                            value={formData.name}
                            onChange={(e) => handleChange('name', e.target.value)}
                            required
                        />
                    </div>

                    <div className="create-group-modal__field">
                        <label className="create-group-modal__label" htmlFor="cg-subject">
                            Subject *
                        </label>
                        <input
                            id="cg-subject"
                            className="create-group-modal__input"
                            placeholder="e.g., Mathematics"
                            value={formData.subject}
                            onChange={(e) => handleChange('subject', e.target.value)}
                            required
                        />
                    </div>

                    <div className="create-group-modal__field">
                        <label className="create-group-modal__label" htmlFor="cg-topic">
                            Topic (optional)
                        </label>
                        <input
                            id="cg-topic"
                            className="create-group-modal__input"
                            placeholder="e.g., Integrals & Series"
                            value={formData.topic}
                            onChange={(e) => handleChange('topic', e.target.value)}
                        />
                    </div>

                    <div className="create-group-modal__field">
                        <label className="create-group-modal__label" htmlFor="cg-desc">
                            Description (optional)
                        </label>
                        <textarea
                            id="cg-desc"
                            className="create-group-modal__textarea"
                            placeholder="What will this study session cover?"
                            value={formData.description}
                            onChange={(e) => handleChange('description', e.target.value)}
                        />
                    </div>

                    <div className="create-group-modal__field">
                        <label className="create-group-modal__label" htmlFor="cg-session">
                            Session time (optional)
                        </label>
                        <input
                            id="cg-session"
                            type="datetime-local"
                            className="create-group-modal__input"
                            value={formData.session_time}
                            onChange={(e) => handleChange('session_time', e.target.value)}
                        />
                    </div>

                    <div className="create-group-modal__row">
                        <div className="create-group-modal__field">
                            <label className="create-group-modal__label" htmlFor="cg-max">
                                Max members
                            </label>
                            <input
                                id="cg-max"
                                type="number"
                                min="2"
                                max="100"
                                className="create-group-modal__input"
                                value={formData.max_members}
                                onChange={(e) =>
                                    handleChange('max_members', parseInt(e.target.value, 10) || 20)
                                }
                            />
                        </div>
                        <div className="create-group-modal__field">
                            <span className="create-group-modal__label" id="cg-access-label">
                                Access
                            </span>
                            <div
                                className="create-group-modal__access"
                                role="radiogroup"
                                aria-labelledby="cg-access-label"
                            >
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={formData.access_type === 'public'}
                                    className="create-group-modal__access-btn"
                                    onClick={() => handleChange('access_type', 'public')}
                                >
                                    <Globe size={18} strokeWidth={2} aria-hidden />
                                    Public
                                </button>
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={formData.access_type === 'private'}
                                    className="create-group-modal__access-btn"
                                    onClick={() => handleChange('access_type', 'private')}
                                >
                                    <Lock size={18} strokeWidth={2} aria-hidden />
                                    Private
                                </button>
                            </div>
                        </div>
                    </div>

                    {formData.access_type === 'private' && (
                        <p className="create-group-modal__hint">
                            <Key size={18} strokeWidth={1.75} aria-hidden />
                            <span>
                                An invite code will be generated automatically when the group is
                                created.
                            </span>
                        </p>
                    )}

                    {error && <p className="create-group-modal__error">{error}</p>}

                    <button
                        type="submit"
                        className="create-group-modal__submit"
                        disabled={submitting}
                    >
                        {submitting ? 'Creating…' : 'Create group'}
                    </button>
                </form>
            </div>
        </div>
    );
}
