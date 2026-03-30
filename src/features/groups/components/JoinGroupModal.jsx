import { useState } from 'react';
import { X, Key } from 'lucide-react';
import './JoinGroupModal.css';

export default function JoinGroupModal({ onClose, onJoinByCode }) {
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
            className="join-group-modal__overlay"
            role="presentation"
            onClick={onClose}
        >
            <div
                className="join-group-modal__panel"
                role="dialog"
                aria-labelledby="join-group-modal-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="join-group-modal__header">
                    <div className="join-group-modal__icon-wrap" aria-hidden>
                        <Key size={22} strokeWidth={1.75} />
                    </div>
                    <h2 id="join-group-modal-title" className="join-group-modal__title">
                        Join with invite code
                    </h2>
                    <button
                        type="button"
                        className="join-group-modal__close"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <X size={22} strokeWidth={2} />
                    </button>
                </div>

                <p className="join-group-modal__lead">
                    Enter the invite code shared by the group creator to join a private study group.
                </p>

                <form onSubmit={handleSubmit}>
                    <input
                        className="join-group-modal__input"
                        placeholder="Enter invite code"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        maxLength={8}
                        autoComplete="off"
                        autoFocus
                    />

                    {error && <p className="join-group-modal__error">{error}</p>}

                    {successMessage && (
                        <p className="join-group-modal__success">{successMessage}</p>
                    )}

                    <button
                        type={successMessage ? 'button' : 'submit'}
                        onClick={successMessage ? onClose : undefined}
                        disabled={submitting}
                        className={
                            successMessage
                                ? 'join-group-modal__submit join-group-modal__submit--secondary'
                                : 'join-group-modal__submit'
                        }
                    >
                        {successMessage ? 'Close' : submitting ? 'Joining…' : 'Join group'}
                    </button>
                </form>
            </div>
        </div>
    );
}
