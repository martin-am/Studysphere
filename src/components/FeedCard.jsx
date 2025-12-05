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

  const styles = {
    card: {
      background: 'var(--bg-secondary)',
      border: '1px solid var(--border-color)',
      padding: '16px',
      borderRadius: '12px',
      marginBottom: '16px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      marginBottom: '12px',
    },
    icon: {
      width: '32px',
      height: '32px',
      marginRight: '10px',
    },
    author: {
      fontWeight: '600',
      fontSize: '1.1rem',
      color: 'var(--text-primary)',
      flex: 1,
    },
    postType: {
      display: 'inline-block',
      padding: '4px 8px',
      backgroundColor: '#e7f3ff',
      color: '#0066cc',
      borderRadius: '4px',
      fontSize: '0.75rem',
      fontWeight: '600',
      marginLeft: 'auto',
    },
    body: {
      fontSize: '1rem',
      color: 'var(--text-primary)',
      wordBreak: 'break-word',
      whiteSpace: 'pre-wrap',
      marginBottom: '12px',
    },
    timestamp: {
      fontSize: '0.8rem',
      color: 'var(--text-secondary)',
      marginBottom: '12px',
    },
    actions: {
      display: 'flex',
      gap: '12px',
      paddingTop: '12px',
      borderTop: '1px solid var(--border-color)',
      alignItems: 'center',
    },
    voteButton: {
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      fontSize: '0.9rem',
      padding: '6px 10px',
      borderRadius: '4px',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      transition: 'all 0.2s ease',
      position: 'relative',
      color: 'var(--text-primary)',
    },
    voteButtonActive: {
      backgroundColor: '#e7f3ff',
      color: '#0066cc',
    },
    voteCount: {
      fontWeight: '600',
      minWidth: '20px',
      textAlign: 'center',
    },
    voteChangeIndicator: {
      position: 'absolute',
      top: '-20px',
      right: '0',
      fontSize: '12px',
      fontWeight: 'bold',
      animation: 'fadeOut 1s ease-out',
    },
    commentButton: {
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      fontSize: '0.9rem',
      padding: '6px 10px',
      borderRadius: '4px',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      transition: 'all 0.2s ease',
      color: 'var(--text-primary)',
    },
    commentsSection: {
      marginTop: '12px',
      paddingTop: '12px',
      borderTop: '1px solid var(--border-color)',
    },
    commentList: {
      maxHeight: '300px',
      overflowY: 'auto',
      marginBottom: '12px',
    },
    comment: {
      backgroundColor: 'var(--bg-primary)',
      padding: '10px 12px',
      borderRadius: '6px',
      marginBottom: '8px',
      fontSize: '0.9rem',
      borderLeft: '3px solid #007bff',
    },
    commentAuthor: {
      fontWeight: '600',
      fontSize: '0.85rem',
      color: '#0066cc',
    },
    commentText: {
      color: 'var(--text-primary)',
      marginTop: '4px',
      wordBreak: 'break-word',
    },
    commentTime: {
      fontSize: '0.75rem',
      color: 'var(--text-secondary)',
      marginTop: '4px',
    },
    commentForm: {
      display: 'flex',
      gap: '8px',
    },
    commentInput: {
      flex: 1,
      padding: '8px 12px',
      border: '1px solid var(--border-color)',
      borderRadius: '6px',
      fontSize: '0.9rem',
      boxSizing: 'border-box',
      backgroundColor: 'var(--bg-primary)',
      color: 'var(--text-primary)',
    },
    commentSubmit: {
      padding: '8px 12px',
      backgroundColor: '#007bff',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: '0.85rem',
      fontWeight: '600',
    },
    errorMessage: {
      color: '#dc3545',
      fontSize: '0.85rem',
      marginBottom: '8px',
      padding: '6px 8px',
      backgroundColor: '#f8d7da',
      borderRadius: '4px',
    },
  };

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
          .single(); // Get single record if it exists

        if (error && error.code !== 'PGRST116') {
          // PGRST116 is "no rows found" which is fine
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

    // Determine the new vote state (toggle off if clicking same type)
    const newVote = userVote === voteType ? null : voteType;

    // 1. Optimistic UI Update (The Math Fix)
    setVoteCount((prevCounts) => {
      let newCounts = { ...prevCounts };

      if (userVote === voteType) {
        // Case A: Removing a vote (e.g. clicking 'up' when already upvoted)
        newCounts[voteType] = Math.max(0, newCounts[voteType] - 1);
      } else if (userVote && userVote !== voteType) {
        // Case B: Switching votes (e.g. going from 'up' to 'down')
        // We must decrement the OLD vote AND increment the NEW vote
        newCounts[userVote] = Math.max(0, newCounts[userVote] - 1);
        newCounts[voteType] = newCounts[voteType] + 1;
      } else {
        // Case C: Fresh vote (e.g. going from null to 'up')
        newCounts[voteType] = newCounts[voteType] + 1;
      }
      return newCounts;
    });

    // Trigger animation
    if (newVote) {
      setVoteAnimation(newVote);
      setTimeout(() => setVoteAnimation(null), 1000);
    }

    // Update local state immediately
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
          // Delete vote
          await supabase.from('post_votes').delete().eq('id', existingVoteRecord.id);
        } else {
          // Update vote (Switch)
          await supabase.from('post_votes').update({ vote_type: newVote }).eq('id', existingVoteRecord.id);
        }
      } else if (newVote !== null) {
        // Insert new vote
        await supabase.from('post_votes').insert([
          { post_id: post.id, client_id: clientId, vote_type: newVote },
        ]);
      }

      if (onVoteChange) {
        onVoteChange(post.id, newVote);
      }
    } catch (err) {
      console.error('Vote failed:', err);
      // Revert optimistic update if DB fails (optional but good practice)
      // setVoteCount(...) // You could revert state here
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



    // 1. REMOVED: The check for clientId (anonymous ID)
    // 2. ADDED: Check for real authenticated user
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
            user_id: user.id,      // <--- Now using the Real Auth ID
            user_email: user.email, // <--- Now sending the Email (fixes the NULL error)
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
        // Check if it's a "relation does not exist" error (table not created)
        if (error.message && error.message.includes('relation') && error.message.includes('does not exist')) {
          setCommentError('⚠️ Comments not set up yet. Please create the post_comments table in Supabase using SUPABASE_SETUP.md');
          console.error('post_comments table does not exist. Please create it using SUPABASE_SETUP.md');
          return;
        }
        throw error;
      }
      setComments(data || []);
      setCommentCount(data.length);
    } catch (err) {
      console.error('Load comments failed:', err);
      setCommentError('Could not load comments. Check console for details.');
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
      case 'event':
        return '📅';
      case 'study_group':
        return '👥';
      default:
        return '💬';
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
      // Try to insert into post_reports table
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
        // Check if table doesn't exist
        if (error.message && error.message.includes('relation') && error.message.includes('does not exist')) {
          setReportMessage('⚠️ Report system not yet configured. Your report has been logged locally. Please contact support.');
          console.info('post_reports table does not exist. Report data:', { postId: post.id, reason: reportReason, description: reportDescription });
        } else {
          throw error;
        }
      } else {
        setReportMessage('✅ Thank you for reporting this post. Our team will review it shortly.');
      }

      // Reset form after 2 seconds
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

  // Helper to extract values from string "[Images: url1, url2]"
  const extractImagesFromText = (text) => {
    if (!text) return { cleanText: '', images: [] };

    // Regex to find [Images: ...] pattern at the end of the text or anywhere
    // Captures the list of URLs inside
    const imageBlockRegex = /\[Images:\s*(.*?)\]/i;
    const match = text.match(imageBlockRegex);

    if (match) {
      const allUrlsString = match[1];
      // Split by comma and clean up whitespace
      const extractedUrls = allUrlsString.split(',').map(url => url.trim()).filter(url => url.length > 0);

      // Remove the [Images: ...] block from text
      const cleanText = text.replace(imageBlockRegex, '').trim();

      return { cleanText, images: extractedUrls };
    }

    return { cleanText: text, images: [] };
  };

  const { cleanText, images: textImages } = extractImagesFromText(post.text);

  // Combine real DB images (if any) with extracted text images
  // Prioritize DB images if they exist, but we can combine if needed.
  // Usually it will be one or the other.
  const displayImages = [...(post.images || []), ...textImages];

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <img
          src="https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PawIcon.png"
          alt="Paw Icon"
          style={styles.icon}
        />
        <span style={styles.author}>Anonymous</span>
        {post.post_type && post.post_type !== 'generic' && (
          <span style={styles.postType}>
            {getPostTypeEmoji()} {post.post_type === 'study_group' ? 'Study Group' : 'Event'}
          </span>
        )}
      </div>

      <div style={styles.body}>{cleanText}</div>

      {/* Display images with Carousel */}
      {displayImages.length > 0 && (
        <ImageCarousel images={displayImages} />
      )}

      <div style={styles.timestamp}>{formatTimeAgo(post.created_at)}</div>

      <div style={styles.actions}>
        {/* Upvote Button */}
        <button
          className={`vote-btn ${userVote === 'up' ? 'up-active' : ''}`}
          onClick={() => handleVote('up')}
          title={userVote === 'up' ? 'Remove upvote' : 'Upvote'}
        >
          👍
          {voteAnimation === 'up' && <span style={{ ...styles.voteChangeIndicator, color: '#28a745' }}>+1</span>}
        </button>

        {/* Net Score Display */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            minWidth: '50px',
            fontWeight: '700',
            fontSize: '0.95rem',
            // Color logic: Green if positive, Red if negative, Grey if 0
            color: voteCount.up - voteCount.down > 0
              ? '#28a745'
              : voteCount.up - voteCount.down < 0
                ? '#dc3545'
                : 'var(--text-secondary)',
          }}
        >
          {voteCount.up - voteCount.down > 0 && '+'}
          {voteCount.up - voteCount.down}
        </div>

        {/* Downvote Button */}
        <button
          className={`vote-btn ${userVote === 'down' ? 'down-active' : ''}`}
          onClick={() => handleVote('down')}
          title={userVote === 'down' ? 'Remove downvote' : 'Downvote'}
        >
          👎
          {voteAnimation === 'down' && <span style={{ ...styles.voteChangeIndicator, color: '#dc3545' }}>+1</span>}
        </button>

        <button
          style={styles.commentButton}
          onClick={handleCommentClick}
          onMouseOver={(e) => (e.target.style.backgroundColor = '#f0f0f0')}
          onMouseOut={(e) => (e.target.style.backgroundColor = 'transparent')}
          title={showComments ? 'Hide comments' : 'Show comments'}
        >
          💬 <span style={{ fontWeight: '600' }}>{commentCount}</span>
        </button>

        <button
          style={styles.commentButton}
          onClick={() => setShowReportModal(true)}
          onMouseOver={(e) => (e.target.style.backgroundColor = '#fff3cd')}
          onMouseOut={(e) => (e.target.style.backgroundColor = 'transparent')}
          title="Report this post"
        >
          Report
        </button>
      </div>

      {showComments && (
        <div style={styles.commentsSection}>
          {commentError && <div style={styles.errorMessage}>{commentError}</div>}

          <div style={styles.commentList}>
            {comments.length === 0 ? (
              <p style={{ color: '#666', fontSize: '0.9rem' }}>No comments yet. Be the first!</p>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} style={styles.comment}>
                  <div style={styles.commentAuthor}>Anonymous</div>
                  <div style={styles.commentText}>{comment.text}</div>
                  <div style={styles.commentTime}>{formatTimeAgo(comment.created_at)}</div>
                </div>
              ))
            )}
          </div>

          <div style={styles.commentForm}>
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
              style={styles.commentInput}
              disabled={isLoadingComments}
            />
            <button
              style={styles.commentSubmit}
              onClick={handleAddComment}
              disabled={isLoadingComments || !newComment.trim()}
              onMouseOver={(e) => {
                if (!isLoadingComments && newComment.trim()) {
                  e.target.style.backgroundColor = '#0056b3';
                }
              }}
              onMouseOut={(e) => {
                e.target.style.backgroundColor = '#007bff';
              }}
            >
              {isLoadingComments ? '...' : 'Post'}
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
              backgroundColor: 'white',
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
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#333', marginBottom: '15px' }}>
              Report This Post
            </h3>

            <p style={{ fontSize: '14px', color: '#666', marginBottom: '15px' }}>
              Help us keep StudySphere safe by reporting inappropriate content. Your report will be reviewed by our team.
            </p>

            {reportMessage && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  marginBottom: '15px',
                  fontSize: '14px',
                  backgroundColor: reportMessage.includes('✅') ? '#d4edda' : reportMessage.includes('⚠️') ? '#fff3cd' : '#f8d7da',
                  color: reportMessage.includes('✅') ? '#155724' : reportMessage.includes('⚠️') ? '#856404' : '#721c24',
                  border: `1px solid ${reportMessage.includes('✅') ? '#c3e6cb' : reportMessage.includes('⚠️') ? '#ffeaa7' : '#f5c6cb'}`,
                }}
              >
                {reportMessage}
              </div>
            )}

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#333', marginBottom: '8px' }}>
                Reason for Report *
              </label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                disabled={isSubmittingReport}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #ccc',
                  borderRadius: '6px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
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
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#333', marginBottom: '8px' }}>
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
                  border: '1px solid #ccc',
                  borderRadius: '6px',
                  fontSize: '14px',
                  minHeight: '100px',
                  boxSizing: 'border-box',
                  fontFamily: 'Arial, sans-serif',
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
                onMouseOver={(e) => {
                  if (!isSubmittingReport && reportReason) {
                    e.target.style.backgroundColor = '#c82333';
                  }
                }}
                onMouseOut={(e) => {
                  if (!isSubmittingReport && reportReason) {
                    e.target.style.backgroundColor = '#dc3545';
                  }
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
                onMouseOver={(e) => (e.target.style.backgroundColor = '#5a6268')}
                onMouseOut={(e) => (e.target.style.backgroundColor = '#6c757d')}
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