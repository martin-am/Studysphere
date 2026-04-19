// src/FeedPage.jsx
import { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import FeedCard from '../features/feed/components/FeedCard';
import { getAppClientIdSync } from '../services/authService';
import '../features/feed/Feed.css';



export default function FeedPage({ refreshTrigger = 0 }) {
  const location = useLocation();
  const [posts, setPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('latest'); // 'latest', 'hot', 'events' // 'study_groups' removed
  const [anonClientUUID, setAnonClientUUID] = useState(null);
  const hasScrolledRef = useRef(false);
  const lastHashRef = useRef('');

  // Reset scroll tracking when hash changes (e.g. clicking different notifications)
  useEffect(() => {
    if (location.hash !== lastHashRef.current) {
      hasScrolledRef.current = false;
      lastHashRef.current = location.hash;
    }
  }, [location.hash]);

  // Scroll to a specific post if the URL has a #post-{id} hash
  useEffect(() => {
    if (isLoading || hasScrolledRef.current || !location.hash) return;
    const targetId = location.hash.slice(1); // e.g. "post-123"
    if (!targetId) return;

    // Small delay to let the DOM render the cards
    const timer = setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        // scrollIntoView with block:'start' + CSS scroll-margin-top handles the navbar offset
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Brief highlight animation
        el.style.transition = 'box-shadow 0.4s ease';
        el.style.boxShadow = '0 0 0 3px rgba(12, 35, 64, 0.4)';
        setTimeout(() => {
          el.style.transition = 'box-shadow 0.6s ease';
          el.style.boxShadow = '';
        }, 2000);
        hasScrolledRef.current = true;
      }
    }, 500); // Longer delay ensures feed is fully laid out
    return () => clearTimeout(timer);
  }, [isLoading, location.hash]);

  useEffect(() => {
    let uuid = getAppClientIdSync();
    setAnonClientUUID(uuid);
  }, []);

  // Fetch posts from Supabase
  const fetchPosts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('feed_posts')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      // Transform posts to include vote counts AND comment counts
      const postsWithVotes = await Promise.all(
        (data || []).map(async (post) => {
          // 1. Fetch Vote Data (Existing)
          const { data: myVoteData } = await supabase
            .from('post_votes')
            .select('vote_type')
            .eq('post_id', post.id)
            .eq('client_id', anonClientUUID)
            .maybeSingle();

          const { data: votes, error: votesError } = await supabase
            .from('post_votes')
            .select('vote_type')
            .eq('post_id', post.id);

          // 2. Fetch Author Profile (New)
          const { data: profile } = post.user_id ? await supabase
            .from('users')
            .select('display_name, profile_picture_url')
            .eq('user_id', post.user_id)
            .maybeSingle() : { data: null };

          // 3. NEW: Fetch Comment Count
          // { count: 'exact', head: true } asks Supabase for just the number, not the actual data
          const { count: commentCount, error: commentError } = await supabase
            .from('post_comments')
            .select('*', { count: 'exact', head: true })
            .eq('post_id', post.id);

          // 3. Construct the Post Object
          if (!votesError && votes) {
            const upvotes = votes.filter((v) => v.vote_type === 'up').length;
            const downvotes = votes.filter((v) => v.vote_type === 'down').length;
            return {
              ...post,
              author: profile,
              upvotes,
              downvotes,
              myVote: myVoteData ? myVoteData.vote_type : null,
              comment_count: commentCount || 0 // Add this property
            };
          }

          return {
            ...post,
            upvotes: 0,
            downvotes: 0,
            myVote: null,
            comment_count: commentCount || 0 // Add this property
          };
        })
      );

      setPosts(postsWithVotes);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching posts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // NEW: useEffect to run fetchPosts when the component mounts or dependencies change
  useEffect(() => {
    // Only fetch posts if we have the client UUID, or if it's not needed (for initial load)
    if (anonClientUUID) {
      fetchPosts();
    }
  }, [refreshTrigger, anonClientUUID]); // Rerun fetch when UUID is available or refresh is triggered

  // NEW: Realtime Subscription for New Posts
  useEffect(() => {
    const channel = supabase
      .channel('global-feed-updates')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'feed_posts'
      }, async (payload) => {
        if (payload.eventType === 'INSERT') {
          const newPost = payload.new;

          // Fetch the user's profile to display properly instead of anonymous
          let profile = null;
          if (newPost.user_id) {
            const { data } = await supabase
              .from('users')
              .select('display_name, profile_picture_url')
              .eq('user_id', newPost.user_id)
              .maybeSingle();
            profile = data;
          }

          // Optimistically add to top of list
          setPosts((currentPosts) => {
            // Deduplication check
            if (currentPosts.some(p => p.id === newPost.id)) return currentPosts;

            // Initialize with defaults for UI
            const postWithDefaults = {
              ...newPost,
              author: profile,
              upvotes: 0,
              downvotes: 0,
              myVote: null,
              comment_count: 0
            };

            // Order correctly (newest first)
            return [postWithDefaults, ...currentPosts].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
          });
        } else if (payload.eventType === 'DELETE') {
          setPosts(currentPosts => currentPosts.filter(p => p.id !== payload.old.id));
        } else if (payload.eventType === 'UPDATE') {
          setPosts(currentPosts => currentPosts.map(p => {
             if (p.id === payload.new.id) {
                return { ...p, ...payload.new, author: p.author || null };
             }
             return p;
          }));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Helper function to detect post type from text content
  const getPostTypeFromText = (text) => {
    if (!text) return 'generic';
    if (text.includes('EVENT:')) return 'event';
    // if (text.includes('STUDY GROUP:')) return 'study_group';
    return 'generic';
  };

  // Apply filters
  useEffect(() => {
    let filtered = [...posts];

    if (activeFilter === 'hot') {
      // Sort by upvotes only (highest upvotes first, negative/low upvote posts at bottom)
      filtered.sort((a, b) => {
        const aUpvotes = a.upvotes || 0;
        const bUpvotes = b.upvotes || 0;
        return bUpvotes - aUpvotes;
      });
    } else if (activeFilter === 'events') {
      // Check post_type column first, then fall back to parsing text
      filtered = filtered.filter((p) => {
        return p.post_type === 'event' || getPostTypeFromText(p.text) === 'event';
      });
    } 
    /* 
    else if (activeFilter === 'study_groups') {
      // Check post_type column first, then fall back to parsing text
      filtered = filtered.filter((p) => {
        return p.post_type === 'study_group' || getPostTypeFromText(p.text) === 'study_group';
      });
    } 
    */
    // 'latest' is the default sorting (already done in fetch)

    setFilteredPosts(filtered);
  }, [posts, activeFilter]);

  // NEW: Function to handle the vote change by updating the database
  const handleVoteChange = async (postId, voteType) => {
    // FeedCard.jsx ALREADY handles database insertion and deletion via feedApi.submitVote.
    // It also ALREADY handles the optimistic UI state update for the immediate user.
    // Therefore, we DO NOT need to blast the entire page with a loading screen.
    // Letting FeedCard handle it silently is the premium, seamless way to go.
  };

  const handleCommentAdded = (postId) => {
    // Could be used to refresh post comment counts if needed
  };

  const renderContent = () => {
    if (isLoading) {
      return <p className="feed-loading">Loading posts...</p>;
    }

    if (error) {
      return <p className="feed-error">Error: {error}</p>;
    }

    if (filteredPosts.length === 0) {
      if (activeFilter === 'events') {
        return <p className="feed-empty">No events posted yet.</p>;
      } 
      /*
      else if (activeFilter === 'study_groups') {
        return <p className="feed-empty">No study groups posted yet.</p>;
      }
      */
      return <p className="feed-empty">No posts yet. Be the first!</p>;
    }

    return filteredPosts.map((post) => (
      <FeedCard
        key={post.id}
        post={post}
        onVoteChange={handleVoteChange}
        onCommentAdded={handleCommentAdded}
      />
    ));
  };

  return (
    <div className="feed-page-container">
      <h2 className="feed-title">Feed</h2>

      {/* Filter Tabs */}
      <div className="feed-filter-bar">
        {[
          { id: 'latest', label: 'Latest' },
          { id: 'hot', label: 'Hot' },
          { id: 'events', label: 'Events' },
          // { id: 'study_groups', label: 'Study Groups' },
        ].map((filter) => (
          <button
            key={filter.id}
            className={`feed-filter-btn ${activeFilter === filter.id ? 'active' : ''}`}
            onClick={() => setActiveFilter(filter.id)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Posts */}
      <div className="feed-list-container">{renderContent()}</div>
    </div>
  );
}
