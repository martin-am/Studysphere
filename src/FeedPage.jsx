// src/FeedPage.jsx
import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import FeedCard from './components/FeedCard';

const styles = {
  container: {
    padding: '16px',
    marginBottom: '80px',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    color: 'var(--text-primary)',
    maxWidth: '600px',
    margin: '0 auto',
  },
  title: {
    fontSize: '2rem',
    fontWeight: '700',
    marginBottom: '16px',
    textAlign: 'left',
    color: 'var(--text-primary)',
  },
  filterContainer: {
    display: 'flex',
    gap: '8px',
    marginBottom: '20px',
    overflowX: 'auto',
    paddingBottom: '8px',
  },
  filterButton: {
    padding: '8px 16px',
    border: '1px solid var(--border-color)',
    borderRadius: '20px',
    backgroundColor: 'var(--bg-secondary)',
    color: 'var(--text-primary)',
    cursor: 'pointer',
    fontSize: '0.9rem',
    fontWeight: '600',
    whiteSpace: 'nowrap',
    transition: 'all 0.2s ease',
  },
  filterButtonActive: {
    backgroundColor: '#007bff',
    color: 'white',
    borderColor: '#007bff',
  },
  noPosts: {
    color: 'var(--text-secondary)',
    textAlign: 'center',
    padding: '20px 0',
  },
  feedContainer: {
    marginTop: '16px',
  },
  loadingText: {
    textAlign: 'center',
    color: 'var(--text-secondary)',
    padding: '20px 0',
  },
};

export default function FeedPage({ refreshTrigger = 0 }) {
  const [posts, setPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('latest'); // 'latest', 'hot', 'events', 'study_groups'

  // Fetch posts from Supabase
  useEffect(() => {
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

        // Transform posts to include vote counts from post_votes table
        const postsWithVotes = await Promise.all(
          (data || []).map(async (post) => {
            const { data: votes, error: votesError } = await supabase
              .from('post_votes')
              .select('vote_type')
              .eq('post_id', post.id);

            if (!votesError && votes) {
              const upvotes = votes.filter((v) => v.vote_type === 'up').length;
              const downvotes = votes.filter((v) => v.vote_type === 'down').length;
              return { ...post, upvotes, downvotes };
            }

            return { ...post, upvotes: 0, downvotes: 0 };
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

    fetchPosts();
  }, [refreshTrigger]);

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

  const handleVoteChange = (postId, voteType) => {
    // Update local state with vote counts
    setPosts((prevPosts) =>
      prevPosts.map((post) => {
        if (post.id === postId) {
          // This is a simplified approach - in production, you might want to fetch from DB
          return { ...post };
        }
        return post;
      })
    );
  };

  const handleCommentAdded = (postId) => {
    // Could be used to refresh post comment counts if needed
  };

  const renderContent = () => {
    if (isLoading) {
      return <p style={styles.loadingText}>Loading posts...</p>;
    }

    if (error) {
      return <p style={styles.loadingText}>Error: {error}</p>;
    }

    if (filteredPosts.length === 0) {
      if (activeFilter === 'events') {
        return <p style={styles.noPosts}>No events posted yet.</p>;
      } else if (activeFilter === 'study_groups') {
        return <p style={styles.noPosts}>No study groups posted yet.</p>;
      }
      return <p style={styles.noPosts}>No posts yet. Be the first!</p>;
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
    <div style={styles.container}>
      <h2 style={styles.title}>Feed</h2>

      {/* Filter Tabs */}
      <div style={styles.filterContainer}>
        {[
          { id: 'latest', label: 'Latest' },
          { id: 'hot', label: 'Hot' },
          { id: 'events', label: 'Events' },
          { id: 'study_groups', label: 'Study Groups' },
        ].map((filter) => (
          <button
            key={filter.id}
            style={{
              ...styles.filterButton,
              ...(activeFilter === filter.id ? styles.filterButtonActive : {}),
            }}
            onClick={() => setActiveFilter(filter.id)}
            onMouseOver={(e) => {
              if (activeFilter !== filter.id) {
                e.target.style.backgroundColor = '#f0f0f0';
              }
            }}
            onMouseOut={(e) => {
              if (activeFilter !== filter.id) {
                e.target.style.backgroundColor = 'white';
              }
            }}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Posts */}
      <div style={styles.feedContainer}>{renderContent()}</div>
    </div>
  );
}
