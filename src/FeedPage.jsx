// src/FeedPage.jsx
import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient'; // <-- 1. IMPORT SUPABASE

// --- Styles (No changes) ---
const styles = {
  container: {
    padding: '16px',
    marginBottom: '80px',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    color: '#333',
    maxWidth: '600px',
    margin: '0 auto',
  },
  title: {
    fontSize: '1.75rem',
    fontWeight: '700',
    marginBottom: '16px',
  },
  textarea: {
    width: '100%',
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #ccc',
    resize: 'none',
    fontSize: '1rem',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },
  postButton: {
    width: '100%',
    background: 'black',
    color: 'white',
    padding: '12px 16px',
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: 'bold',
    marginTop: '8px',
  },
  feedContainer: {
    marginTop: '24px',
  },
  noPosts: {
    color: '#666',
    textAlign: 'center',
    padding: '20px 0',
  },
  postItem: {
    background: '#f4f4f4',
    border: '1px solid #e8e8e8',
    padding: '14px',
    borderRadius: '8px',
    marginBottom: '12px',
    wordBreak: 'break-word',
    whiteSpace: 'pre-wrap',
  },
  timestamp: {
    fontSize: '0.8rem',
    color: '#666',
    marginTop: '8px',
    textAlign: 'right',
  },
};
// --- End of styles ---

export default function FeedPage() {
  const [posts, setPosts] = useState([]);
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- 2. REMOVED API_URL ---

  // --- 3. REWRITTEN useEffect to FETCH posts from Supabase ---
  useEffect(() => {
    const fetchPosts = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // This is the Supabase query
        const { data, error } = await supabase
          .from('feed_posts') // Your table name
          .select('*') // Get all columns
          .order('created_at', { ascending: false }); // Newest first

        if (error) {
          throw error; // Throw the Supabase error
        }
        setPosts(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPosts();
  }, []); // Empty array means this runs once

  // --- 4. REWRITTEN handlePost to INSERT with Supabase ---
  const handlePost = async () => {
    const postText = text.trim();
    if (!postText) return;

    // We'll set loading state for the button
    setIsLoading(true);
    setError(null);

    try {
      // This is the Supabase insert
      const { data: newPost, error } = await supabase
        .from('feed_posts')
        .insert({ text: postText }) // Insert the new row
        .select() // Ask Supabase to return the new row
        .single(); // We expect just one new row back

      if (error) {
        throw error;
      }

      setPosts([newPost, ...posts]); // Add the new post to the top
      setText(''); // Clear the input
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false); // Stop loading
    }
  };

  // --- 5. RENDER LOGIC (No changes, it's fully compatible) ---
  const renderContent = () => {
    if (isLoading && posts.length === 0) {
      // Only show "Loading" on the first load
      return <p style={styles.noPosts}>Loading posts...</p>;
    }

    if (error && posts.length === 0) {
      return <p style={styles.noPosts}>Error: {error}</p>;
    }

    if (posts.length === 0) {
      return <p style={styles.noPosts}>No posts yet. Be the first!</p>;
    }

    return posts.map((p) => (
      <div key={p.id} style={styles.postItem}>
        {p.text}
        <div style={styles.timestamp}>
          {new Date(p.created_at).toLocaleString()}
        </div>
      </div>
    ));
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Anonymous Feed</h2>
      <textarea
        rows={4}
        placeholder="Share something..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        style={styles.textarea}
        disabled={isLoading} // This now disables the textarea while posting
      />
      <button onClick={handlePost} style={styles.postButton} disabled={isLoading}>
        {/* The button will now show "Posting..." during insert */}
        {isLoading ? 'Posting...' : 'Post'}
      </button>

      {/* Show post-specific errors here */}
      {error && !isLoading && (
        <p style={{ color: 'red', textAlign: 'center', marginTop: '10px' }}>
          Error: {error}
        </p>
      )}

      <div style={styles.feedContainer}>{renderContent()}</div>
    </div>
  );
}