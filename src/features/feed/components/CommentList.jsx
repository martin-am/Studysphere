import React, { useState, useCallback } from 'react';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { feedApi } from '../../../features/feed/api/feedApi';
import { checkProfanity } from '../../../utils/profanityFilter';
import { supabase } from '../../../supabaseClient';

export default function CommentList({ postId, onCommentAdded }) {
    const queryClient = useQueryClient();
    const [newComment, setNewComment] = useState('');
    const [commentError, setCommentError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Suspense query inherently requires no loading state checking
    const { data: comments } = useSuspenseQuery({
        queryKey: ['post_comments', postId],
        queryFn: () => feedApi.getComments(postId),
    });

    const handleAddComment = useCallback(async () => {
        if (!newComment.trim()) {
            setCommentError('Please enter a comment');
            return;
        }

        const { isHarmful } = checkProfanity(newComment);
        if (isHarmful) {
            setCommentError('Your comment contains inappropriate language. Please revise and try again.');
            return;
        }

        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            setCommentError('🔒 You must be signed in to leave a comment.');
            return;
        }

        setIsSubmitting(true);
        setCommentError('');

        try {
            await feedApi.addComment({
                postId,
                userId: user.id,
                userEmail: user.email,
                text: newComment,
            });

            setNewComment('');
            queryClient.invalidateQueries({ queryKey: ['post_comments', postId] });

            if (onCommentAdded) {
                onCommentAdded(postId);
            }
        } catch (err) {
            console.error('Comment failed:', err);
            // Fallback message handles any foreign key errors if tables are missing locally
            setCommentError(err.message?.includes('does not exist') ? '⚠️ Comments not set up yet.' : 'Failed to post comment.');
        } finally {
            setIsSubmitting(false);
        }
    }, [newComment, postId, onCommentAdded, queryClient]);

    const formatTimeAgo = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const seconds = Math.floor((now - date) / 1000);

        let interval = seconds / 31536000;
        if (interval > 1) return Math.floor(interval) + 'y';
        interval = seconds / 2592000;
        if (interval > 1) return Math.floor(interval) + 'mo';
        interval = seconds / 86400;
        if (interval > 1) return Math.floor(interval) + 'd';
        interval = seconds / 3600;
        if (interval > 1) return Math.floor(interval) + 'h';
        interval = seconds / 60;
        if (interval > 1) return Math.floor(interval) + 'm';
        return "now";
    };

    return (
        <div className="fc-comments-container">
            {commentError && (
                <div style={{ color: '#dc3545', fontSize: '0.85rem', marginBottom: '8px', padding: '6px 8px', backgroundColor: '#f8d7da', borderRadius: '4px' }}>
                    {commentError}
                </div>
            )}

            <div className="fc-comment-list">
                {comments.length === 0 ? (
                    <div className="empty-comments">
                        <span style={{ fontSize: '2rem' }}>💭</span>
                        <p>No comments yet. Start the conversation!</p>
                    </div>
                ) : (
                    comments.map((comment) => (
                        <div key={comment.id} className="fc-comment-item">
                            <div className="fc-comment-meta">
                                <span className="fc-comment-author">Someone</span>
                                <span className="fc-comment-time">{formatTimeAgo(comment.created_at)}</span>
                            </div>
                            <div className="fc-comment-text">{comment.text}</div>
                        </div>
                    ))
                )}
            </div>

            <div className="fc-comment-input-area">
                <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            handleAddComment();
                        }
                    }}
                    placeholder="Write a comment..."
                    className="fc-input"
                    disabled={isSubmitting}
                />
                <button
                    className="fc-send-btn"
                    onClick={handleAddComment}
                    disabled={isSubmitting || !newComment.trim()}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13"></line>
                        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                    </svg>
                </button>
            </div>
        </div>
    );
}
