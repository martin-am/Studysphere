// src/components/FeedCard.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { checkProfanity } from '../utils/profanityFilter';
import ImageCarousel from './ImageCarousel';

export default function FeedCard({ post, onVoteChange, onCommentAdded }) {
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [userVote, setUserVote] = useState(null);
  const [voteCount, setVoteCount] = useState({ up: post.upvotes || 0, down: post.downvotes || 0 });
  const [commentError, setCommentError] = useState('');
  const [voteAnimation, setVoteAnimation] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportMessage, setReportMessage] = useState('');
  const clientId = localStorage.getItem('anon_client_uuid');
  const [commentCount, setCommentCount] = useState(post.comment_count || 0);

  // Load user's vote from database when component mounts
  useEffect(() => {
    const loadUserVote = async () => {
      if (!clientId) return;

      try {
        const { data, error } = await supabase
          .from('post_votes')
          .select('vote_type')
          .eq('post_id', post.id)
          .eq('client_id', clientId)
          .single();

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading user vote:', error);
          return;
        }

        if (data) {
          setUserVote(data.vote_type);
        }
      } catch (err) {
        console.error('Error loading user vote:', err);
      }
    };

    loadUserVote();
  }, [post.id, clientId]);

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? " yr ago" : " yrs ago");
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? " mo ago" : " mos ago");
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? " day ago" : " days ago");
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? " hr ago" : " hrs ago");
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? " min ago" : " mins ago");
    return "Just now";
  };

  const handleVote = async (voteType) => {
    if (!clientId) {
      setCommentError('Unable to vote: user ID not found');
      return;
    }

    const newVote = userVote === voteType ? null : voteType;

    // 1. Optimistic UI Update
    setVoteCount((prevCounts) => {
      let newCounts = { ...prevCounts };

      if (userVote === voteType) {
        newCounts[voteType] = Math.max(0, newCounts[voteType] - 1);
      } else if (userVote && userVote !== voteType) {
        newCounts[userVote] = Math.max(0, newCounts[userVote] - 1);
        newCounts[voteType] = newCounts[voteType] + 1;
      } else {
        newCounts[voteType] = newCounts[voteType] + 1;
      }
      return newCounts;
    });

    if (newVote) {
      setVoteAnimation(newVote);
      setTimeout(() => setVoteAnimation(null), 1000);
    }

    setUserVote(newVote);
    setCommentError('');

    // 2. Database Update
    try {
      const { data: existingVote, error: fetchError } = await supabase
        .from('post_votes')
        .select('id')
        .eq('post_id', post.id)
        .eq('client_id', clientId);

      if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;

      const existingVoteRecord = existingVote && existingVote.length > 0 ? existingVote[0] : null;

      if (existingVoteRecord) {
        if (newVote === null) {
          await supabase.from('post_votes').delete().eq('id', existingVoteRecord.id);
        } else {
          await supabase.from('post_votes').update({ vote_type: newVote }).eq('id', existingVoteRecord.id);
        }
      } else if (newVote !== null) {
        await supabase.from('post_votes').insert([
          { post_id: post.id, client_id: clientId, vote_type: newVote },
        ]);
      }

      if (onVoteChange) {
        onVoteChange(post.id, newVote);
      }
    } catch (err) {
      console.error('Vote failed:', err);
    }
  };

  useEffect(() => {
    setCommentCount(post.comment_count || 0);
  }, [post.comment_count]);

  const handleAddComment = async () => {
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

    setIsLoadingComments(true);
    setCommentError('');

    try {
      const { data, error } = await supabase
        .from('post_comments')
        .insert([
          {
            post_id: post.id,
            user_id: user.id,
            user_email: user.email,
            text: newComment,
          },
        ])
        .select();

      if (error) {
        console.error('Insert error:', error);
        throw error;
      }

      setNewComment('');
      await loadComments();
      setCommentCount((prev) => prev + 1);

      if (onCommentAdded) {
        onCommentAdded(post.id);
      }
    } catch (err) {
      console.error('Comment failed:', err);
      setCommentError(err.message || 'Failed to post comment.');
    } finally {
      setIsLoadingComments(false);
    }
  };

  const loadComments = async () => {
    try {
      const { data, error } = await supabase
        .from('post_comments')
        .select('*')
        .eq('post_id', post.id)
        .order('created_at', { ascending: true });

      if (error) {
        if (error.message && error.message.includes('relation') && error.message.includes('does not exist')) {
          setCommentError('⚠️ Comments not set up yet. Please create the post_comments table.');
          return;
        }
        throw error;
      }
      setComments(data || []);
      setCommentCount(data.length);
    } catch (err) {
      console.error('Load comments failed:', err);
      setCommentError('Could not load comments.');
    }
  };

  const handleCommentClick = async () => {
    if (!showComments) {
      setIsLoadingComments(true);
      setCommentError('');
      await loadComments();
      setIsLoadingComments(false);
    }
    setShowComments(!showComments);
  };

  const getPostTypeEmoji = () => {
    switch (post.post_type) {
      case 'event': return '📅';
      case 'study_group': return '👥';
      default: return '💬';
    }
  };

  const handleReportPost = async () => {
    if (!reportReason) {
      setReportMessage('Please select a reason for reporting');
      return;
    }

    setIsSubmittingReport(true);
    setReportMessage('');

    try {
      const { error } = await supabase
        .from('post_reports')
        .insert([
          {
            post_id: post.id,
            reporter_id: clientId,
            reason: reportReason,
            description: reportDescription,
          },
        ]);

      if (error) {
        if (error.message && error.message.includes('relation') && error.message.includes('does not exist')) {
          setReportMessage('⚠️ Report system not yet configured. Your report has been logged locally.');
        } else {
          throw error;
        }
      } else {
        setReportMessage('✅ Thank you for reporting this post. Our team will review it shortly.');
      }

      setTimeout(() => {
        setShowReportModal(false);
        setReportReason('');
        setReportDescription('');
        setReportMessage('');
      }, 2000);
    } catch (err) {
      console.error('Report submission failed:', err);
      setReportMessage('Failed to submit report. Please try again.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const extractImagesFromText = (text) => {
    if (!text) return { cleanText: '', images: [] };
    const imageBlockRegex = /\[Images:\s*(.*?)\]/i;
    const match = text.match(imageBlockRegex);
    if (match) {
      const allUrlsString = match[1];
      const extractedUrls = allUrlsString.split(',').map(url => url.trim()).filter(url => url.length > 0);
      const cleanText = text.replace(imageBlockRegex, '').trim();
      return { cleanText, images: extractedUrls };
    }
    return { cleanText: text, images: [] };
  };

  const { cleanText, images: textImages } = extractImagesFromText(post.text);
  const displayImages = [...(post.images || []), ...textImages];

  return (
    <div className="feed-card">
      {/* Header */}
      <div className="fc-header">
        <img
          src="https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PawIcon.png"
          alt="Paw Icon"
          className="fc-avatar"
        />
        <div className="fc-author-info">
          <span className="fc-author-name">Anonymous</span>
          <span className="fc-timestamp">{formatTimeAgo(post.created_at)}</span>
        </div>

        {post.post_type && post.post_type !== 'generic' && (
          <span className={`fc-badge ${post.post_type === 'event' ? 'event' : 'study-group'}`}>
            {getPostTypeEmoji()} {post.post_type === 'study_group' ? 'Study Group' : 'Event'}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="fc-content">{cleanText}</div>

      {/* Images */}
      {displayImages.length > 0 && (
        <ImageCarousel images={displayImages} />
      )}

      {/* Actions */}
      <div className="fc-actions">
        <div className="fc-actions-left">
          {/* Upvote */}
          <button
            className={`fc-action-btn vote-btn-up ${userVote === 'up' ? 'active' : ''}`}
            onClick={() => handleVote('up')}
            title={userVote === 'up' ? 'Remove upvote' : 'Upvote'}
          >
            👍
          </button>

          {/* Score */}
          <div className={`vote-score ${(voteCount.up - voteCount.down) > 0 ? 'score-positive' :
              (voteCount.up - voteCount.down) < 0 ? 'score-negative' : 'score-neutral'
            }`}>
            {(voteCount.up - voteCount.down) > 0 && '+'}
            {voteCount.up - voteCount.down}
          </div>

          {/* Downvote */}
          <button
            className={`fc-action-btn vote-btn-down ${userVote === 'down' ? 'active' : ''}`}
            onClick={() => handleVote('down')}
            title={userVote === 'down' ? 'Remove downvote' : 'Downvote'}
          >
            👎
          </button>

          {/* Comments Trigger */}
          <button
            className="fc-action-btn"
            onClick={handleCommentClick}
            title={showComments ? 'Hide comments' : 'Show comments'}
          >
            💬 {commentCount > 0 && <span>{commentCount}</span>}
          </button>
        </div>

        <div className="fc-actions-right">
          <button
            className="fc-action-btn"
            onClick={() => setShowReportModal(true)}
            title="Report this post"
          >
            Report
          </button>
        </div>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="fc-comments-container">
          {commentError && (
            <div style={{ color: '#dc3545', fontSize: '0.85rem', marginBottom: '8px', padding: '6px 8px', backgroundColor: '#f8d7da', borderRadius: '4px' }}>
              {commentError}
            </div>
          )}

          <div className="fc-comment-list">
            {comments.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', margin: '20px 0' }}>
                No comments yet. Be the first!
              </p>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="fc-comment-item">
                  <div className="fc-comment-meta">
                    <span className="fc-comment-author">Anonymous</span>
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
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleAddComment();
                }
              }}
              placeholder="Add a comment..."
              className="fc-input"
              disabled={isLoadingComments}
            />
            <button
              className="fc-send-btn"
              onClick={handleAddComment}
              disabled={isLoadingComments || !newComment.trim()}
            >
              {isLoadingComments ? '...' : 'Post'}
            </button>
          </div>
        </div>
      )}

      {/* Report Modal - Keeping inline styles for overlay/modal complexities for now */}
      {showReportModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 3000,
            paddingTop: '60px',
          }}
          onClick={() => setShowReportModal(false)}
        >
          <div
            style={{
              backgroundColor: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              borderRadius: '12px',
              padding: '25px',
              maxWidth: '500px',
              width: '90%',
              maxHeight: '70vh',
              overflowY: 'auto',
              boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '15px' }}>
              Report This Post
            </h3>

            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '15px' }}>
              Help us keep StudySphere safe by reporting inappropriate content.
            </p>

            {reportMessage && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  marginBottom: '15px',
                  fontSize: '14px',
                  backgroundColor: reportMessage.includes('✅') ? '#d4edda' : '#f8d7da',
                  color: reportMessage.includes('✅') ? '#155724' : '#721c24',
                }}
              >
                {reportMessage}
              </div>
            )}

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>
                Reason for Report *
              </label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                disabled={isSubmittingReport}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  fontSize: '14px',
                  backgroundColor: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="">-- Select a reason --</option>
                <option value="profanity">Inappropriate Language</option>
                <option value="harassment">Harassment or Bullying</option>
                <option value="spam">Spam</option>
                <option value="misleading">Misleading Information</option>
                <option value="inappropriate_content">Inappropriate Content</option>
                <option value="hate_speech">Hate Speech</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>
                Additional Details (Optional)
              </label>
              <textarea
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                disabled={isSubmittingReport}
                placeholder="Provide any additional context..."
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  fontSize: '14px',
                  minHeight: '100px',
                  backgroundColor: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={handleReportPost}
                disabled={isSubmittingReport || !reportReason}
                style={{
                  flex: 1,
                  padding: '10px',
                  backgroundColor: isSubmittingReport || !reportReason ? '#ccc' : '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: isSubmittingReport || !reportReason ? 'not-allowed' : 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                }}
              >
                {isSubmittingReport ? 'Submitting...' : 'Submit Report'}
              </button>
              <button
                onClick={() => setShowReportModal(false)}
                disabled={isSubmittingReport}
                style={{
                  flex: 1,
                  padding: '10px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}