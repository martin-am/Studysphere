// src/FeedPage.jsx
import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient'; // <-- 1. IMPORT SUPABASE

// --- Styles (Updated) ---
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
    fontSize: '2rem',    // Larger font
    fontWeight: '700',
    marginBottom: '16px',
    textAlign: 'left',     // Align title to the left
  },
  textarea: { // Unchanged
    width: '100%',
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #ccc',
    resize: 'none',
    fontSize: '1rem',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },
  postButton: { // Unchanged
    width: '100%',
    background: '#007bff',
    color: 'white',
    padding: '12px 16px',
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: 'bold',
    marginTop: '8px',
  },
  feedContainer: { // Unchanged
    marginTop: '24px',
  },
  noPosts: { // Unchanged
    color: '#666',
    textAlign: 'center',
    padding: '20px 0',
  },
  // --- POST ITEM STYLES (Completely new) ---
  postItem: {
    background: '#ffffff', // White card
    border: '1px solid #e0e0e0', // Lighter border
    padding: '16px',
    borderRadius: '12px', // More rounded
    marginBottom: '16px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.05)', // Subtle shadow
    textAlign: 'left', // Align text to the left
  },
  postHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '12px',
  },
  pawIcon: {
    width: '32px',
    height: '32px',
    marginRight: '10px',
  },
  postAuthor: {
    fontWeight: '600',
    fontSize: '1.1rem',
    color: '#000',
  },
  postBody: {
    fontSize: '1rem',
    color: '#333',
    wordBreak: 'break-word',
    whiteSpace: 'pre-wrap', // Keeps your line breaks
    marginBottom: '12px',
  },
  timestamp: {
    fontSize: '0.8rem',
    color: '#666',
    textAlign: 'left', // Aligned with the rest of the post
  },
};
// --- End of styles ---

// --- ADD THIS HELPER FUNCTION ---
function formatTimeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);

  let interval = seconds / 31536000; // years
  if (interval > 1) {
    return Math.floor(interval) + (Math.floor(interval) === 1 ? " yr ago" : " yrs ago");
  }
  interval = seconds / 2592000; // months
  if (interval > 1) {
    return Math.floor(interval) + (Math.floor(interval) === 1 ? " mo ago" : " mos ago");
  }
  interval = seconds / 86400; // days
  if (interval > 1) {
    return Math.floor(interval) + (Math.floor(interval) === 1 ? " day ago" : " days ago");
  }
  interval = seconds / 3600; // hours
  if (interval > 1) {
    return Math.floor(interval) + (Math.floor(interval) === 1 ? " hr ago" : " hrs ago");
  }
  interval = seconds / 60; // minutes
  if (interval > 1) {
    return Math.floor(interval) + (Math.floor(interval) === 1 ? " min ago" : " mins ago");
  }
  return "Just now";
}
// --- END HELPER FUNCTION ---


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
  // --- 5. RENDER LOGIC (Updated to new design) ---
  const renderContent = () => {
    if (isLoading && posts.length === 0) {
      return <p style={styles.noPosts}>Loading posts...</p>;
    }

    if (error && posts.length === 0) {
      return <p style={styles.noPosts}>Error: {error}</p>;
    }

    if (posts.length === 0) {
      return <p style={styles.noPosts}>No posts yet. Be the first!</p>;
  t }

    return posts.map((p) => (
      <div key={p.id} style={styles.postItem}>
        <div style={styles.postHeader}>
          <img 
            src="https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PawIcon.png" 
            alt="Paw Icon" 
            style={styles.pawIcon} 
          />
          <span style={styles.postAuthor}>Anonymous</span>
        </div>
        <div style={styles.postBody}>
          {p.text}
        </div>
        <div style={styles.timestamp}>
          {formatTimeAgo(p.created_at)}
        </div>
      </div>
    ));
  };


  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Feed</h2>

      {/* Show post-specific errors here */}
      {error && !isLoading && (
        <p style={{ color: 'red', textAlign: 'center', marginTop: '10px' }}>
          Error: {error}
        </p>
      )}

      <div style={styles.feedContainer}>{renderContent()}</div>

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
    </div>
  );
}