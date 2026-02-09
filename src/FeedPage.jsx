// src/FeedPage.jsx
import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import FeedCard from './components/FeedCard';
import './Feed.css'; // Enable premium styles



export default function FeedPage({ refreshTrigger = 0 }) {
  const [posts, setPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('latest'); // 'latest', 'hot', 'events', 'study_groups'
  const [anonClientUUID, setAnonClientUUID] = useState(null);

  useEffect(() => {
    let uuid = localStorage.getItem('anon_client_uuid');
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
            .eq('client_id', anonClientUUID) // Ensure this matches your column name (client_id vs anon_client_uuid)
            .maybeSingle();

          const { data: votes, error: votesError } = await supabase
            .from('post_votes')
            .select('vote_type')
            .eq('post_id', post.id);

          // 2. NEW: Fetch Comment Count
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
    console.log("🔌 Feed: Initializing Subscription...");
    const channel = supabase
      .channel('feed-updates')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'feed_posts'
      }, (payload) => {
        console.log("🔔 Feed: New Data Received!", payload);
        const newPost = payload.new;

        // Optimistically add to top of list
        setPosts((currentPosts) => {
          // Deduplication check
          if (currentPosts.some(p => p.id === newPost.id)) {
            console.log("⚠️ Feed: Duplicate post ignored", newPost.id);
            return currentPosts;
          }

          console.log("✅ Feed: Adding new post to UI", newPost.id);

          // Initialize with defaults for UI
          const postWithDefaults = {
            ...newPost,
            upvotes: 0,
            downvotes: 0,
            myVote: null,
            comment_count: 0
          };

          return [postWithDefaults, ...currentPosts];
        });
      })
      .subscribe((status, err) => {
        console.log(`🔌 Feed: Subscription Status: ${status}`, err ? err : "");
      });

    return () => {
      console.log("🔌 Feed: Cleaning up subscription");
      supabase.removeChannel(channel);
    };
  }, []);

  // Helper function to detect post type from text content
  const getPostTypeFromText = (text) => {
    if (!text) return 'generic';
    if (text.includes('📅 EVENT:')) return 'event';
    if (text.includes('👥 STUDY GROUP:')) return 'study_group';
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
    } else if (activeFilter === 'study_groups') {
      // Check post_type column first, then fall back to parsing text
      filtered = filtered.filter((p) => {
        return p.post_type === 'study_group' || getPostTypeFromText(p.text) === 'study_group';
      });
    }
    // 'latest' is the default sorting (already done in fetch)

    setFilteredPosts(filtered);
  }, [posts, activeFilter]);

  // NEW: Function to handle the vote change by updating the database
  const handleVoteChange = async (postId, voteType) => {
    if (!anonClientUUID) return; // Cannot vote without an ID

    try {
      // 1. Check if the client has already voted on this post
      const { data: existingVote, error: checkError } = await supabase
        .from('post_votes')
        .select('vote_type')
        .eq('post_id', postId)
        .eq('anon_client_uuid', anonClientUUID)
        .single();

      if (checkError && checkError.code !== 'PGRST116') { // PGRST116 means 'no rows found'
        throw checkError;
      }

      let newVoteType = voteType;

      if (existingVote) {
        if (existingVote.vote_type === voteType) {
          // Case 1: Client is clicking the same vote again -> DELETE the vote
          const { error: deleteError } = await supabase
            .from('post_votes')
            .delete()
            .eq('post_id', postId)
            .eq('anon_client_uuid', anonClientUUID);

          if (deleteError) throw deleteError;
          newVoteType = null; // Mark as vote removed
        } else {
          // Case 2: Client is switching the vote (up to down, or down to up) -> UPDATE the vote
          const { error: updateError } = await supabase
            .from('post_votes')
            .update({ vote_type: voteType })
            .eq('post_id', postId)
            .eq('anon_client_uuid', anonClientUUID);

          if (updateError) throw updateError;
        }
      } else {
        // Case 3: Client is casting a new vote -> INSERT the vote
        const { error: insertError } = await supabase
          .from('post_votes')
          .insert([
            { post_id: postId, anon_client_uuid: anonClientUUID, vote_type: voteType }
          ]);

        if (insertError) throw insertError;
      }

      // 2. Refetch the updated vote counts for *all* posts (or just the changed one)
      // For simplicity and immediate visual update, we refetch everything.
      // In a real app, you would optimize this.
      await fetchPosts(); // We need a way to call the fetchPosts from the useEffect

    } catch (err) {
      console.error('Error handling vote change:', err);
      // You might want to show an error message to the user here
    }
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
      } else if (activeFilter === 'study_groups') {
        return <p className="feed-empty">No study groups posted yet.</p>;
      }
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
          { id: 'study_groups', label: 'Study Groups' },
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
