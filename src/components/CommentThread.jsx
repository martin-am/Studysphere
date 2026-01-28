// src/components/CommentThread.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { getCurrentUser } from '../services/authService';

export default function CommentThread({ floorId }) {
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [user, setUser] = useState(null);

    useEffect(() => {
        fetchComments();
        getCurrentUser().then(setUser);

        // Suggestion: Subscribe to real-time changes
        const channel = supabase
            .channel('schema-db-changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'floor_comments',
                    filter: `floor_id=eq.${floorId}`
                },
                (payload) => {
                    fetchComments(); // Refresh on any change
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [floorId]);

    const fetchComments = async () => {
        try {
            const { data, error } = await supabase
                .from('floor_comments')
                .select('*')
                .eq('floor_id', floorId)
                .order('created_at', { ascending: false }); // Newest first

            if (error) throw error;
            setComments(data || []);
        } catch (err) {
            console.error("Error loading comments:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        setSubmitting(true);
        try {
            const { error } = await supabase
                .from('floor_comments')
                .insert({
                    floor_id: floorId,
                    text: newComment.trim(),
                    user_id: user?.id || null // Null means anonymous
                });

            if (error) throw error;

            setNewComment("");
        } catch (err) {
            console.error("Error posting comment:", err);
            alert("Failed to post comment");
        } finally {
            setSubmitting(false);
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = Math.floor((now - date) / 1000); // seconds

        if (diff < 60) return 'Just now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        return date.toLocaleDateString();
    };

    return (
        <div className="comment-thread">
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '15px' }}>Discussion</h3>

            {/* Input Area */}
            <form onSubmit={handleSubmit} style={{ marginBottom: '25px' }}>
                <div style={{ position: 'relative' }}>
                    <textarea
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Share an update or tip (anonymous)..."
                        style={{
                            width: '100%',
                            padding: '12px',
                            paddingRight: '50px',
                            borderRadius: '20px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-secondary)',
                            color: 'var(--text-primary)',
                            minHeight: '40px',
                            resize: 'none',
                            fontSize: '14px',
                            boxSizing: 'border-box' // Fix padding issues
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSubmit(e);
                            }
                        }}
                    />
                    <button
                        type="submit"
                        disabled={submitting || !newComment.trim()}
                        style={{
                            position: 'absolute',
                            right: '8px',
                            bottom: '8px',
                            background: 'none',
                            border: 'none',
                            color: '#007bff',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                            opacity: submitting || !newComment.trim() ? 0.5 : 1
                        }}
                    >
                        ➤
                    </button>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginLeft: '10px', marginTop: '4px' }}>
                    Pressed for time? {user ? "Posting as " + user.email : "Posting anonymously"}
                </div>
            </form>

            {/* Comments List */}
            {loading ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>Loading...</div>
            ) : comments.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                    No comments yet. Be the first!
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {comments.map(comment => (
                        <div key={comment.id} style={{
                            backgroundColor: 'var(--bg-secondary)',
                            padding: '12px 16px',
                            borderRadius: '12px',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                        }}>
                            <div style={{ fontSize: '14px', color: 'var(--text-primary)', marginBottom: '6px', whiteSpace: 'pre-wrap' }}>
                                {comment.text}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
                                <span>{comment.user_id ? "Verified Student" : "Anonymous"}</span>
                                <span>{formatDate(comment.created_at)}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
