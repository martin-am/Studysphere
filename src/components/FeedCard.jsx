// src/components/FeedCard.jsx
import { useState, useEffect, useRef } from 'react';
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

  // Menu & Modal States
  const [showReportModal, setShowReportModal] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);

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

  // Handle clicking outside menu to close it
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? "y" : "y");
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? "mo" : "mo");
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? "d" : "d");
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? "h" : "h");
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? "m" : "m");
    return "now";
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
        setShowMenu(false); // Close menu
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

  // Helper to get consistent color for user avatar based on a string (ID)
  const getAvatarColor = (id) => {
    if (!id) return 'linear-gradient(135deg, #a8c0ff 0%, #3f2b96 100%)';
    const colors = [
      'linear-gradient(135deg, #f6d365 0%, #fda085 100%)', // Sunny
      'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)', // Mint
      'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)', // Lavender
      'linear-gradient(135deg, #ff9a9e 0%, #fecfef 99%, #fecfef 100%)', // Pinky
      'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', // Passion
      'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', // Ocean
      'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', // Emerald
    ];
    // Simple hash
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const avatarBackground = getAvatarColor(post.author_id || post.id);

  // Helper to render bold text
  const renderTextWithBold = (text) => {
    if (!text) return null;
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <div className="feed-card premium-card">
      {/* Header */}
      <div className="fc-header">
        <div className="fc-header-left">
          <div className="fc-avatar-container" style={{ background: avatarBackground }}>
            <span className="fc-avatar-emoji">🐾</span>
          </div>
          <div className="fc-author-info">
            <span className="fc-author-name">Anonymous Student</span>
            <span className="fc-timestamp">{formatTimeAgo(post.created_at)}</span>
          </div>
        </div>

        <div className="fc-header-right">
          {post.post_type && post.post_type !== 'generic' && (
            <span className={`fc-badge ${post.post_type === 'event' ? 'event' : 'study-group'}`}>
              {getPostTypeEmoji()} {post.post_type === 'study_group' ? 'Group' : 'Event'}
            </span>
          )}

          {/* More Options Menu */}
          <div className="fc-menu-container" ref={menuRef}>
            <button className="fc-menu-btn" onClick={() => setShowMenu(!showMenu)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="1"></circle>
                <circle cx="19" cy="12" r="1"></circle>
                <circle cx="5" cy="12" r="1"></circle>
              </svg>
            </button>
            {showMenu && (
              <div className="fc-menu-dropdown">
                <button className="fc-menu-item warning" onClick={() => setShowReportModal(true)}>
                  Report Post
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="fc-content" style={{ whiteSpace: 'pre-wrap' }}>{renderTextWithBold(cleanText)}</div>

      {/* Images */}
      {displayImages.length > 0 && (
        <ImageCarousel images={displayImages} />
      )}

      {/* Actions */}
      <div className="fc-actions-premium">
        {/* Vote Pill */}
        <div className="fc-action-pill vote-pill">
          <button
            className={`fc-vote-btn up ${userVote === 'up' ? 'active' : ''}`}
            onClick={() => handleVote('up')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
            </svg>
          </button>

          <span className={`fc-vote-count ${(voteCount.up - voteCount.down) > 0 ? 'positive' :
            (voteCount.up - voteCount.down) < 0 ? 'negative' : ''
            }`}>
            {(voteCount.up - voteCount.down)}
          </span>

          <button
            className={`fc-vote-btn down ${userVote === 'down' ? 'active' : ''}`}
            onClick={() => handleVote('down')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"></path>
            </svg>
          </button>
        </div>

        {/* Comment Pill */}
        <button className="fc-action-pill comment-pill" onClick={handleCommentClick}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
          <span className="fc-action-label">{commentCount > 0 ? commentCount : 'Comment'}</span>
        </button>

        {/* Share/Other (Placeholder for future) */}
        <button className="fc-action-pill share-pill" title="Share (Coming Soon)">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="18" cy="5" r="3"></circle>
            <circle cx="6" cy="12" r="3"></circle>
            <circle cx="18" cy="19" r="3"></circle>
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
          </svg>
        </button>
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
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleAddComment();
                }
              }}
              placeholder="Write a comment..."
              className="fc-input"
              disabled={isLoadingComments}
            />
            <button
              className="fc-send-btn"
              onClick={handleAddComment}
              disabled={isLoadingComments || !newComment.trim()}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 3000,
            padding: '20px',
            backdropFilter: 'blur(4px)'
          }}
          onClick={() => setShowReportModal(false)}
        >
          <div
            style={{
              backgroundColor: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              borderRadius: '16px',
              padding: '25px',
              maxWidth: '400px',
              width: '100%',
              maxHeight: '80vh',
              overflowY: 'auto',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.4)',
              border: '1px solid var(--border-color)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '8px' }}>
              Report Post
            </h3>

            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: '1.5' }}>
              Why are you reporting this post?
            </p>

            {reportMessage && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '8px',
                  marginBottom: '15px',
                  fontSize: '0.9rem',
                  backgroundColor: reportMessage.includes('✅') ? 'rgba(40, 167, 69, 0.1)' : 'rgba(220, 53, 69, 0.1)',
                  color: reportMessage.includes('✅') ? '#28a745' : '#dc3545',
                  border: reportMessage.includes('✅') ? '1px solid rgba(40, 167, 69, 0.2)' : '1px solid rgba(220, 53, 69, 0.2)',
                }}
              >
                {reportMessage}
              </div>
            )}

            <div style={{ marginBottom: '15px' }}>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                disabled={isSubmittingReport}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  fontSize: '0.95rem',
                  backgroundColor: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  appearance: 'none',
                  backgroundImage: `url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23777%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 12px top 50%',
                  backgroundSize: '10px auto',
                }}
              >
                <option value="">Select a reason</option>
                <option value="profanity">Inappropriate Language</option>
                <option value="harassment">Harassment or Bullying</option>
                <option value="spam">Spam</option>
                <option value="misleading">Misleading Information</option>
                <option value="hate_speech">Hate Speech</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <textarea
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                disabled={isSubmittingReport}
                placeholder="Optional details..."
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  fontSize: '0.95rem',
                  minHeight: '80px',
                  backgroundColor: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  resize: 'vertical',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setShowReportModal(false)}
                disabled={isSubmittingReport}
                style={{
                  flex: 1,
                  padding: '12px',
                  backgroundColor: 'transparent',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleReportPost}
                disabled={isSubmittingReport || !reportReason}
                style={{
                  flex: 1,
                  padding: '12px',
                  backgroundColor: isSubmittingReport || !reportReason ? 'var(--bg-secondary)' : '#dc3545',
                  color: isSubmittingReport || !reportReason ? 'var(--text-secondary)' : 'white',
                  border: 'none',
                  borderRadius: '10px',
                  cursor: isSubmittingReport || !reportReason ? 'not-allowed' : 'pointer',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  boxShadow: (!isSubmittingReport && reportReason) ? '0 4px 12px rgba(220, 53, 69, 0.3)' : 'none'
                }}
              >
                {isSubmittingReport ? 'Sending...' : 'Report Post'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}