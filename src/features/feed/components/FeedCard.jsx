import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { feedApi } from '../../../features/feed/api/feedApi';
import ImageCarousel from '../../../components/ImageCarousel';
import SuspenseLoader from '../../../components/SuspenseLoader';
import { getAppClientIdSync } from '../../../services/authService';
import { supabase } from '../../../supabaseClient';
import { Calendar, Users, MessageSquare, UserRound, ThumbsUp, ThumbsDown } from 'lucide-react';
import { getMyGroups } from '../../../features/groups/services/groupService';
import { sendMessage } from '../../../features/groups/services/groupMessageService';

const CommentList = React.lazy(() => import('./CommentList'));

export default function FeedCard({ post, onVoteChange, onCommentAdded }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [showComments, setShowComments] = useState(false);
  const [userVote, setUserVote] = useState(null);
  const [voteCount, setVoteCount] = useState({ up: post.upvotes || 0, down: post.downvotes || 0 });
  const [_voteAnimation, setVoteAnimation] = useState(null);
  const [_commentError, setCommentError] = useState('');

  // Menu & Modal States
  const [showReportModal, setShowReportModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareGroups, setShareGroups] = useState([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);

  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportMessage, setReportMessage] = useState('');
  const [reportMessageType, setReportMessageType] = useState('error'); // 'success' | 'warning' | 'error'
  const [editText, setEditText] = useState(post.text || '');
  const [editMessage, setEditMessage] = useState('');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [isSubmittingDelete, setIsSubmittingDelete] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(() => {
    try {
      const cachedUser = JSON.parse(localStorage.getItem('user') || 'null');
      return cachedUser?.id || null;
    } catch (_err) {
      return null;
    }
  });
  const [localPostText, setLocalPostText] = useState(post.text || '');
  const [isDeleted, setIsDeleted] = useState(false);
  const [commentCount, setCommentCount] = useState(post.comment_count || 0);
  const [isUpdatingAttendance, setIsUpdatingAttendance] = useState(false);
  const [attendanceError, setAttendanceError] = useState('');
  const clientId = getAppClientIdSync();
  const isEventPost = post.post_type === 'event';

  const { data: existingVote } = useQuery({
    queryKey: ['post_vote', post.id, clientId],
    queryFn: () => feedApi.getUserVote(post.id, clientId),
    enabled: !!clientId,
  });

  const { data: attendanceStatus } = useQuery({
    queryKey: ['post_event_attendance_status', post.id, currentUserId || clientId],
    queryFn: () =>
      feedApi.getPostEventAttendanceStatus({
        postId: post.id,
        userId: currentUserId,
        clientId,
      }),
    enabled: isEventPost && !!(currentUserId || clientId),
  });

  useEffect(() => {
    if (existingVote) {
      setUserVote(existingVote.vote_type);
    }
  }, [existingVote]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data?.user?.id || null);
    });
  }, []);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUserId = session?.user?.id || null;
      setCurrentUserId(nextUserId);
      if (!nextUserId) {
        setShowMenu(false);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    setLocalPostText(post.text || '');
    setEditText(post.text || '');
  }, [post.text]);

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

  const handleVote = useCallback(async (voteType) => {
    if (!clientId) {
      setCommentError('Unable to vote: user ID not found');
      return;
    }

    const newVote = userVote === voteType ? null : voteType;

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

    try {
      await feedApi.submitVote({
        postId: post.id,
        clientId,
        voteType: newVote,
        existingVoteRecord: existingVote,
      });

      queryClient.invalidateQueries({ queryKey: ['post_vote', post.id, clientId] });

      if (onVoteChange) {
        onVoteChange(post.id, newVote);
      }
    } catch (err) {
      console.error('Vote failed:', err);
    }
  }, [clientId, userVote, post.id, existingVote, onVoteChange, queryClient]);

  useEffect(() => {
    setCommentCount(post.comment_count || 0);
  }, [post.comment_count]);

  const handleCommentAdded = useCallback((postId) => {
    setCommentCount((prev) => prev + 1);
    if (onCommentAdded) {
      onCommentAdded(postId);
    }
  }, [onCommentAdded]);

  const handleCommentClick = () => {
    setShowComments(!showComments);
  };

  const handleToggleAttendance = useCallback(async () => {
    if (!currentUserId && !clientId) return;

    setAttendanceError('');
    setIsUpdatingAttendance(true);
    try {
      await feedApi.setPostEventAttendance({
        postId: post.id,
        userId: currentUserId,
        clientId,
        attending: !attendanceStatus,
      });
      queryClient.invalidateQueries({ queryKey: ['post_event_attendance_status', post.id] });
      queryClient.invalidateQueries({ queryKey: ['post_event_attendance_count', post.id] });
    } catch (err) {
      console.error('Attendance update failed:', err);
      setAttendanceError(err?.message || 'Could not update attendance.');
    } finally {
      setIsUpdatingAttendance(false);
    }
  }, [post.id, currentUserId, clientId, attendanceStatus, queryClient]);

  const getPostTypeIcon = () => {
    switch (post.post_type) {
      case 'event': return <Calendar size={14} />;
      case 'study_group': return <Users size={14} />;
      default: return <MessageSquare size={14} />;
    }
  };

  const handleReportPost = useCallback(async () => {
    if (!reportReason) {
      setReportMessage('Please select a reason for reporting');
      setReportMessageType('error');
      return;
    }

    if (!currentUserId) {
      setReportMessage('Please sign in to report posts.');
      setReportMessageType('warning');
      return;
    }

    setIsSubmittingReport(true);
    setReportMessage('');

    try {
      await feedApi.reportPost({
        postId: post.id,
        reporterId: currentUserId,
        reason: reportReason,
        description: reportDescription,
      });

      setReportMessage('Thanks for reporting this post. Our team will review it shortly.');
      setReportMessageType('success');

      setTimeout(() => {
        setShowReportModal(false);
        setReportReason('');
        setReportDescription('');
        setReportMessage('');
        setReportMessageType('error');
        setShowMenu(false);
      }, 2000);
    } catch (err) {
      console.error('Report submission failed:', err);
      const lowerMessage = (err?.message || '').toLowerCase();
      if (lowerMessage.includes('duplicate key value violates unique constraint') || lowerMessage.includes('post_reports_unique_reporter_post')) {
        setReportMessage('You already reported this post. Thanks for helping keep the community safe.');
        setReportMessageType('warning');
      } else if (err.message && err.message.includes('relation') && err.message.includes('does not exist')) {
        setReportMessage('Report system is not configured yet.');
        setReportMessageType('error');
      } else if (err.message && (err.message.toLowerCase().includes('row-level security') || err.message.toLowerCase().includes('permission denied'))) {
        setReportMessage('Report blocked by database permissions (RLS).');
        setReportMessageType('error');
      } else {
        setReportMessage(err.message || 'Failed to submit report. Please try again.');
        setReportMessageType('error');
      }
    } finally {
      setIsSubmittingReport(false);
    }
  }, [reportReason, currentUserId, post.id, reportDescription]);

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

  const { cleanText: localCleanText, images: textImages } = extractImagesFromText(localPostText);
  const displayImages = [...(post.images || []), ...textImages];
  const canManagePost = !!currentUserId && !!post.user_id && currentUserId === post.user_id;

  const handleEditPost = useCallback(async () => {
    const nextText = editText.trim();
    if (!nextText) {
      setEditMessage('Post text cannot be empty.');
      return;
    }

    setIsSubmittingEdit(true);
    setEditMessage('');
    try {
      await feedApi.updatePost({
        postId: post.id,
        clientId,
        userId: currentUserId,
        text: nextText,
      });
      setLocalPostText(nextText);
      setEditMessage('Post updated.');
      setTimeout(() => {
        setShowEditModal(false);
        setShowMenu(false);
      }, 700);
    } catch (err) {
      setEditMessage(err.message || 'Failed to update post.');
    } finally {
      setIsSubmittingEdit(false);
    }
  }, [editText, post.id, clientId, currentUserId]);

  const handleDeletePost = useCallback(async () => {
    setIsSubmittingDelete(true);
    setEditMessage('');
    try {
      await feedApi.deletePost({
        postId: post.id,
        clientId,
        userId: currentUserId,
      });
      setShowDeleteModal(false);
      setShowMenu(false);
      setIsDeleted(true);
    } catch (err) {
      setEditMessage(err.message || 'Failed to delete post.');
    } finally {
      setIsSubmittingDelete(false);
    }
  }, [post.id, clientId, currentUserId]);

  const handleShareClick = async () => {
    setShowShareModal(true);
    setShareMessage('');
    if (currentUserId && shareGroups.length === 0) {
      setIsLoadingGroups(true);
      try {
        const groups = await getMyGroups(currentUserId);
        setShareGroups(groups);
      } catch (e) {
        console.error("Error loading groups for sharing", e);
      } finally {
        setIsLoadingGroups(false);
      }
    }
  };

  const handleExternalShare = async () => {
    const shareText = `Check out this post on StudySphere!\n\n${authorDisplayName}: "${localCleanText}"`;
    const shareUrl = window.location.origin + '/feed';

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'StudySphere Post',
          text: shareText,
          url: shareUrl
        });
      } catch (err) {
        if (err.name !== 'AbortError') console.error('Error sharing:', err);
      }
    } else {
      navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setShareMessage('Link and text copied to clipboard!');
      setTimeout(() => setShareMessage(''), 2500);
    }
  };

  const handleShareToGroup = (groupId, groupName) => {
    const shareUrl = window.location.origin + '/feed#post-' + post.id;
    const content = `Check out this post on StudySphere!\n\n${authorDisplayName}: "${localCleanText}"\n\nLink: ${shareUrl}`;
    
    setShowShareModal(false);
    navigate(`/groups/${groupId}`, { state: { prefillMessage: content } });
  };

  const openReportModal = useCallback(() => {
    setShowReportModal(true);
    if (!currentUserId) {
      setReportMessage('You must be signed in to submit a report.');
      setReportMessageType('warning');
      return;
    }
    setReportMessage('');
    setReportMessageType('error');
  }, [currentUserId]);

  const renderTextWithBold = (text) => {
    if (!text) return null;
    
    // Split by both bold markers and status tags (supporting both old [Free] and new Free formats)
    const parts = text.split(/(\*\*\[?Free\]?\*\*|\*\*\[?Busy\]?\*\*|\*\*\[?Class\]?\*\*|\*\*.*?\*\*)/g);
    
    return parts.map((part, index) => {
      // Handle Status Badges
      const cleanPart = part.replace(/\*\*/g, '').replace(/[[\]]/g, '');
      
      if (cleanPart === 'Free') {
        return <span key={index} className="status-badge free">Free</span>;
      }
      if (cleanPart === 'Busy') {
        return <span key={index} className="status-badge busy">Busy</span>;
      }
      if (cleanPart === 'Class') {
        return <span key={index} className="status-badge class">Class</span>;
      }
      
      // Handle Regular Bold
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  const author = post.author || {};
  const isPostAnonymous = post.is_anonymous === true;
  const authorDisplayName = isPostAnonymous ? "Anonymous User" : (author.display_name || "Anonymous Student");

  // Avatar Options (sync with ProfilePage)
  const avatarOptions = [
    "/profile-icons/avatar-0.png",
    "/profile-icons/avatar-1.png",
    "/profile-icons/avatar-2.png",
    "/profile-icons/avatar-3.png",
    "/profile-icons/avatar-4.png",
    "/profile-icons/avatar-5.png",
    "/profile-icons/avatar-6.png",
  ];

  const renderAvatar = () => {
    if (isPostAnonymous) {
      return (
        <div className="fc-avatar-container fc-avatar-container--anonymous" aria-hidden>
          <UserRound size={20} strokeWidth={1.75} />
        </div>
      );
    }

    const avatarIndex = parseInt(author.profile_picture_url, 10) || 0;
    const avatarSrc = avatarOptions[avatarIndex] || avatarOptions[0];

    return (
      <div className="fc-avatar-container" style={{ border: '1px solid var(--border-color)', overflow: 'hidden' }}>
        <img 
          src={avatarSrc} 
          alt={authorDisplayName} 
          style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
        />
      </div>
    );
  };

  if (isDeleted) return null;

  return (
    <div className="feed-card premium-card" id={`post-${post.id}`}>
      <div className="fc-header">
        <div className="fc-header-left">
          {renderAvatar()}
          <div className="fc-author-info">
            <span className="fc-author-name">{authorDisplayName}</span>
            <span className="fc-timestamp">{formatTimeAgo(post.created_at)}</span>
          </div>
        </div>

        <div className="fc-header-right">
          <div className="fc-header-right-stack">
            {post.post_type && post.post_type !== 'generic' && (
              <span className={`fc-badge ${post.post_type === 'event' ? 'event' : 'study-group'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                {getPostTypeIcon()} {post.post_type === 'study_group' ? 'Group' : 'Event'}
              </span>
            )}

            {isEventPost && (
              <button
                onClick={handleToggleAttendance}
                disabled={isUpdatingAttendance}
                className="fc-attend-top-btn"
                title={attendanceStatus ? 'Remove attendance' : 'Mark as attending'}
              >
                <span>{attendanceStatus ? 'Attending' : 'Attend'}</span>
              </button>
            )}
          </div>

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
                {canManagePost ? (
                  <>
                    <button
                      className="fc-menu-item"
                      onClick={() => {
                        setEditMessage('');
                        setEditText(localPostText);
                        setShowEditModal(true);
                      }}
                    >
                      Edit Post
                    </button>
                    <button className="fc-menu-item warning" onClick={() => setShowDeleteModal(true)}>
                      Delete Post
                    </button>
                    <button className="fc-menu-item warning" onClick={openReportModal}>
                      Report Post
                    </button>
                  </>
                ) : (
                  <button className="fc-menu-item warning" onClick={openReportModal}>
                    Report Post
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="fc-content" style={{ whiteSpace: 'pre-wrap' }}>{renderTextWithBold(localCleanText)}</div>

      {displayImages.length > 0 && (
        <ImageCarousel images={displayImages} />
      )}

      <div className="fc-actions-premium">
        <div className="fc-action-pill vote-pill">
          <button
            type="button"
            className={`fc-vote-btn up ${userVote === 'up' ? 'active' : ''}`}
            onClick={() => handleVote('up')}
            aria-pressed={userVote === 'up'}
            aria-label={userVote === 'up' ? 'Remove upvote' : 'Upvote'}
          >
            <ThumbsUp
              size={20}
              strokeWidth={userVote === 'up' ? 2.25 : 2}
              fill={userVote === 'up' ? 'currentColor' : 'none'}
              aria-hidden
            />
          </button>

          <span
            className={`fc-vote-count ${(voteCount.up - voteCount.down) > 0 ? 'positive' :
              (voteCount.up - voteCount.down) < 0 ? 'negative' : ''
              }`}
          >
            {(voteCount.up - voteCount.down)}
          </span>

          <button
            type="button"
            className={`fc-vote-btn down ${userVote === 'down' ? 'active' : ''}`}
            onClick={() => handleVote('down')}
            aria-pressed={userVote === 'down'}
            aria-label={userVote === 'down' ? 'Remove downvote' : 'Downvote'}
          >
            <ThumbsDown
              size={20}
              strokeWidth={userVote === 'down' ? 2.25 : 2}
              fill={userVote === 'down' ? 'currentColor' : 'none'}
              aria-hidden
            />
          </button>
        </div>

        <button className="fc-action-pill comment-pill" onClick={handleCommentClick}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
          <span className="fc-action-label">{commentCount > 0 ? commentCount : 'Comment'}</span>
        </button>

        <button className="fc-action-pill share-pill" onClick={handleShareClick} title="Share Post">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="18" cy="5" r="3"></circle>
            <circle cx="6" cy="12" r="3"></circle>
            <circle cx="18" cy="19" r="3"></circle>
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
          </svg>
        </button>
      </div>
      {attendanceError && (
        <div style={{ marginTop: '8px', fontSize: '12px', color: '#b91c1c' }}>
          {attendanceError}
        </div>
      )}

      {showComments && (
        <SuspenseLoader>
          <CommentList postId={post.id} onCommentAdded={handleCommentAdded} />
        </SuspenseLoader>
      )}

      {showReportModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.58)',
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
              borderRadius: '14px',
              padding: '24px',
              maxWidth: '400px',
              width: '100%',
              maxHeight: '80vh',
              overflowY: 'auto',
              boxShadow: '0 18px 42px rgba(0, 0, 0, 0.34)',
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
                  padding: '11px 13px',
                  borderRadius: '10px',
                  marginBottom: '16px',
                  fontSize: '0.92rem',
                  backgroundColor:
                    reportMessageType === 'success'
                      ? 'rgba(12, 35, 64, 0.08)'
                      : reportMessageType === 'warning'
                        ? 'var(--bg-secondary)'
                        : 'rgba(185, 28, 28, 0.08)',
                  color:
                    reportMessageType === 'success'
                      ? '#0c2340'
                      : reportMessageType === 'warning'
                        ? 'var(--text-primary)'
                        : '#b91c1c',
                  border:
                    reportMessageType === 'success'
                      ? '1px solid rgba(12, 35, 64, 0.18)'
                      : reportMessageType === 'warning'
                        ? '1px solid var(--border-color)'
                        : '1px solid rgba(185, 28, 28, 0.2)',
                  lineHeight: '1.45',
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
                  border: '1px solid rgba(12, 35, 64, 0.2)',
                  borderRadius: '10px',
                  fontSize: '0.95rem',
                  backgroundColor: 'var(--bg-primary)',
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
                  border: '1px solid rgba(12, 35, 64, 0.2)',
                  borderRadius: '10px',
                  fontSize: '0.95rem',
                  minHeight: '80px',
                  backgroundColor: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  resize: 'vertical',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowReportModal(false)}
                disabled={isSubmittingReport}
                style={{
                  flex: 1,
                  minHeight: '44px',
                  padding: '12px',
                  backgroundColor: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  fontSize: '0.92rem',
                  fontWeight: '700',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleReportPost}
                disabled={isSubmittingReport || !reportReason}
                style={{
                  flex: 1,
                  minHeight: '44px',
                  padding: '12px',
                  backgroundColor: isSubmittingReport || !reportReason ? 'var(--bg-secondary)' : '#c74858',
                  color: isSubmittingReport || !reportReason ? 'var(--text-secondary)' : '#ffffff',
                  border: isSubmittingReport || !reportReason ? '1px solid var(--border-color)' : '1px solid #c74858',
                  borderRadius: '10px',
                  cursor: isSubmittingReport || !reportReason ? 'not-allowed' : 'pointer',
                  fontSize: '0.92rem',
                  fontWeight: '700',
                  letterSpacing: '0.01em',
                  boxShadow: (!isSubmittingReport && reportReason) ? '0 2px 7px rgba(199, 72, 88, 0.18)' : 'none'
                }}
              >
                {isSubmittingReport ? 'Sending...' : 'Report Post'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="fc-modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="fc-modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="fc-modal-title">Edit Post</h3>
            <p className="fc-modal-subtitle">Update your post text.</p>
            <textarea
              className="fc-modal-textarea"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={5}
            />
            {editMessage && <div className="fc-modal-message">{editMessage}</div>}
            <div className="fc-modal-actions">
              <button className="fc-modal-btn secondary" onClick={() => setShowEditModal(false)} disabled={isSubmittingEdit}>
                Cancel
              </button>
              <button className="fc-modal-btn primary" onClick={handleEditPost} disabled={isSubmittingEdit}>
                {isSubmittingEdit ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fc-modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="fc-modal-card fc-modal-card--danger" onClick={(e) => e.stopPropagation()}>
            <h3 className="fc-modal-title">Delete Post</h3>
            <p className="fc-modal-subtitle">This action cannot be undone.</p>
            {editMessage && <div className="fc-modal-message">{editMessage}</div>}
            <div className="fc-modal-actions">
              <button className="fc-modal-btn secondary" onClick={() => setShowDeleteModal(false)} disabled={isSubmittingDelete}>
                Cancel
              </button>
              <button className="fc-modal-btn danger" onClick={handleDeletePost} disabled={isSubmittingDelete}>
                {isSubmittingDelete ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showShareModal && (
        <div className="fc-modal-overlay" onClick={() => setShowShareModal(false)}>
          <div className="fc-modal-card fc-share-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="fc-modal-title fc-share-modal-title">Share Post</h3>
            
            {shareMessage && (
              <div className="fc-share-feedback">
                {shareMessage}
              </div>
            )}

            <button 
              className="fc-modal-btn primary fc-share-primary-btn"
              onClick={handleExternalShare}
            >
              Share Externally / Copy Link
            </button>
            
            <p className="fc-modal-subtitle fc-share-subtitle">Or share to a group:</p>
            
            {isLoadingGroups ? (
              <p className="fc-share-helper-text">Loading your groups...</p>
            ) : shareGroups.length > 0 ? (
              <div className="fc-share-group-list">
                {shareGroups.map(group => (
                  <button 
                    key={group.id} 
                    className="fc-modal-btn secondary fc-share-group-btn"
                    onClick={() => handleShareToGroup(group.id, group.name)}
                  >
                    Share to <b>{group.name}</b>
                  </button>
                ))}
              </div>
            ) : (
                <p className="fc-share-helper-text">
                    {currentUserId ? "You aren't in any active groups." : "Sign in to share to groups."}
                </p>
            )}

            <button 
              className="fc-modal-btn secondary fc-share-cancel-btn"
              onClick={() => setShowShareModal(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}