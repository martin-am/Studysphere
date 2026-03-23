import React, { useState, useCallback } from 'react';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { feedApi } from '../../../features/feed/api/feedApi';
import { checkProfanity } from '../../../utils/profanityFilter';
import { supabase } from '../../../supabaseClient';
import { PawPrint } from 'lucide-react';

export default function CommentList({ postId, onCommentAdded }) {
    const queryClient = useQueryClient();
    const [newComment, setNewComment] = useState('');
    const [commentError, setCommentError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Initial anonymous state from localStorage or default to true
    const [isAnonymous, setIsAnonymous] = useState(() => {
        const saved = localStorage.getItem("isAnonymous");
        // User wants comments to be anonymous by default (TRUE)
        return saved !== null ? saved === "true" : true;
    });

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
                isAnonymous,
            });

            setNewComment('');
            queryClient.invalidateQueries({ queryKey: ['post_comments', postId] });

            if (onCommentAdded) {
                onCommentAdded(postId);
            }
        } catch (err) {
            console.error('Comment failed:', err);
            // Fallback message handles any foreign key errors if tables are missing locally
            setCommentError(err.message?.includes('does not exist') ? 'Comments not set up yet.' : 'Failed to post comment.');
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

    const avatarOptions = [
        "/profile-icons/avatar-0.png",
        "/profile-icons/avatar-1.png",
        "/profile-icons/avatar-2.png",
        "/profile-icons/avatar-3.png",
        "/profile-icons/avatar-4.png",
        "/profile-icons/avatar-5.png",
        "/profile-icons/avatar-6.png",
    ];

    const renderCommentAvatar = (comment) => {
        const isAnon = comment.is_anonymous;
        const author = comment.users || {};
        
        if (isAnon) {
            const anonymousGradient = 'linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)';
            return (
                <div style={{ 
                    width: '32px', 
                    height: '32px', 
                    borderRadius: '10px', 
                    background: anonymousGradient, 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    color: 'white',
                    flexShrink: 0
                }}>
                    <PawPrint size={14} />
                </div>
            );
        }

        const avatarIndex = parseInt(author.profile_picture_url, 10) || 0;
        const avatarSrc = avatarOptions[avatarIndex] || avatarOptions[0];

        return (
            <div style={{ 
                width: '32px', 
                height: '32px', 
                borderRadius: '10px', 
                border: '1px solid var(--border-color)', 
                overflow: 'hidden',
                flexShrink: 0
            }}>
                <img 
                    src={avatarSrc} 
                    alt={author.display_name || 'User'} 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                />
            </div>
        );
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
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5 }}>
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                            <path d="M8 9h8"></path>
                            <path d="M8 13h6"></path>
                        </svg>
                        <p>No comments yet. Start the conversation!</p>
                    </div>
                ) : (
                    comments.map((comment) => (
                        <div key={comment.comment_id || comment.id} className="fc-comment-item" style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                            {renderCommentAvatar(comment)}
                            <div style={{ flex: 1 }}>
                                <div className="fc-comment-meta">
                                    <span className={`fc-comment-author ${comment.is_anonymous ? 'anonymous' : ''}`}>
                                        {comment.is_anonymous ? 'Anonymous User' : (comment.users?.display_name || 'Someone')}
                                    </span>
                                    <span className="fc-comment-time">{formatTimeAgo(comment.created_at)}</span>
                                </div>
                                <div className="fc-comment-text">{comment.text}</div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="fc-comment-input-area-wrapper">
                <div className="fc-comment-anonymous-toggle">
                    <div
                        className={`fc-toggle-slider ${isAnonymous ? 'active' : ''}`}
                        onClick={() => setIsAnonymous(!isAnonymous)}
                    >
                        <div className="fc-toggle-knob" />
                    </div>
                    <span className="fc-toggle-label">Comment Anonymously</span>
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
        </div>
    );
}
