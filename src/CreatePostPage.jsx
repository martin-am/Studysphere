// src/CreatePostPage.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "./supabaseClient";
import { checkProfanity } from "./utils/profanityFilter";
import { compressImage, generateUniqueFilename, revokePreviewUrl } from "./utils/imageUtils";
import ImageUpload from "./components/ImageUpload";

export default function CreatePostPage() {
  const navigate = useNavigate();
  const [postType, setPostType] = useState("generic");
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [images, setImages] = useState([]); // Array of { file, preview, id }
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");

  const [eventDetails, setEventDetails] = useState({
    date: "",
    startTime: "",
    endTime: "",
    location: "",
  });

  const [studyGroupDetails, setStudyGroupDetails] = useState({
    subject: "",
    maxMembers: 5,
  });

  // NEW: Auth state
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Check auth on mount
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Cleanup preview URLs on unmount
  useEffect(() => {
    return () => {
      images.forEach(img => revokePreviewUrl(img.preview));
    };
  }, []);

  const styles = {
    container: {
      maxWidth: "600px",
      margin: "0 auto",
      padding: "20px",
      fontFamily: "Arial, sans-serif",
      marginBottom: "100px",
    },
    title: {
      fontSize: "28px",
      fontWeight: "bold",
      color: "var(--text-primary)",
      marginBottom: "20px",
    },
    postTypeSelector: {
      display: "flex",
      gap: "10px",
      marginBottom: "20px",
      flexWrap: "wrap",
    },
    postTypeButton: {
      padding: "10px 16px",
      border: "2px solid var(--border-color)",
      borderRadius: "8px",
      backgroundColor: "var(--bg-secondary)",
      color: "var(--text-primary)",
      cursor: "pointer",
      fontSize: "14px",
      fontWeight: "600",
      transition: "all 0.2s ease",
    },
    postTypeButtonActive: {
      backgroundColor: "#007bff",
      color: "white",
      borderColor: "#007bff",
    },
    chatBox: {
      backgroundColor: "var(--bg-secondary)",
      border: "1px solid var(--border-color)",
      borderRadius: "12px",
      padding: "16px",
      marginBottom: "20px",
    },
    formGroup: {
      marginBottom: "16px",
    },
    label: {
      display: "block",
      fontSize: "14px",
      fontWeight: "600",
      color: "var(--text-primary)",
      marginBottom: "8px",
    },
    input: {
      width: "100%",
      padding: "10px 12px",
      border: "1px solid var(--border-color)",
      borderRadius: "6px",
      fontSize: "14px",
      boxSizing: "border-box",
      backgroundColor: "var(--bg-primary)",
      color: "var(--text-primary)",
    },
    textarea: {
      width: "100%",
      padding: "12px",
      border: "1px solid var(--border-color)",
      borderRadius: "6px",
      fontSize: "14px",
      fontFamily: "Arial, sans-serif",
      minHeight: "150px",
      resize: "vertical",
      boxSizing: "border-box",
      backgroundColor: "var(--bg-primary)",
      color: "var(--text-primary)",
    },
    buttonGroup: {
      display: "flex",
      gap: "10px",
      marginTop: "20px",
    },
    submitButton: {
      flex: 1,
      padding: "12px",
      backgroundColor: "#007bff",
      color: "white",
      border: "none",
      borderRadius: "6px",
      cursor: "pointer",
      fontSize: "16px",
      fontWeight: "600",
      disabled: true,
      opacity: 0.6,
    },
    submitButtonEnabled: {
      opacity: 1,
      cursor: "pointer",
    },
    cancelButton: {
      flex: 1,
      padding: "12px",
      backgroundColor: "#6c757d",
      color: "white",
      border: "none",
      borderRadius: "6px",
      cursor: "pointer",
      fontSize: "16px",
      fontWeight: "600",
    },
    errorMessage: {
      color: "#dc3545",
      backgroundColor: "#f8d7da",
      border: "1px solid #f5c6cb",
      padding: "12px",
      borderRadius: "6px",
      marginBottom: "16px",
    },
    twoColumnLayout: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: "12px",
    },
    progressBar: {
      width: "100%",
      height: "4px",
      backgroundColor: "var(--border-color)",
      borderRadius: "2px",
      marginTop: "8px",
      overflow: "hidden",
    },
    progressFill: {
      height: "100%",
      backgroundColor: "#007bff",
      borderRadius: "2px",
      transition: "width 0.3s ease",
    },
  };

  /**
   * Upload images to Supabase Storage
   * @param {Array} imageFiles - Array of image objects with file property
   * @returns {Promise<string[]>} Array of public URLs
   */
  const uploadImages = async (imageFiles) => {
    const urls = [];
    const totalImages = imageFiles.length;

    for (let i = 0; i < imageFiles.length; i++) {
      const imageObj = imageFiles[i];
      const file = imageObj.file;

      try {
        // Compress image before upload
        const compressedBlob = await compressImage(file, {
          maxWidth: 1920,
          maxHeight: 1920,
          quality: 0.85
        });

        // Generate unique filename
        const filename = generateUniqueFilename(file.name);
        const filePath = `posts/${filename}`;

        // Upload to Supabase Storage
        const { data, error: uploadError } = await supabase.storage
          .from('post_images')
          .upload(filePath, compressedBlob, {
            contentType: 'image/jpeg',
            upsert: false
          });

        if (uploadError) {
          console.error('Upload error:', uploadError);
          throw uploadError;
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('post_images')
          .getPublicUrl(filePath);

        urls.push(urlData.publicUrl);

        // Update progress
        setUploadProgress(Math.round(((i + 1) / totalImages) * 100));

      } catch (err) {
        console.error(`Failed to upload image ${file.name}:`, err);
        throw new Error(`Failed to upload ${file.name}`);
      }
    }

    return urls;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate content
    if (!content.trim()) {
      setError("Please enter some content");
      return;
    }

    if (postType === "event") {
      if (!title || !eventDetails.date || !eventDetails.startTime) {
        setError("Please fill in all required event fields");
        return;
      }
    } else if (postType === "study_group") {
      if (!title || !studyGroupDetails.subject) {
        setError("Please fill in all required study group fields");
        return;
      }
    } else if (postType === "generic" && !content.trim()) {
      setError("Please enter some content");
      return;
    }

    // Check for profanity
    const { isHarmful } = checkProfanity(content);
    if (isHarmful) {
      setError("Your post contains inappropriate language. Please revise and try again.");
      return;
    }

    setIsLoading(true);
    setError("");
    setUploadProgress(0);

    const clientId = localStorage.getItem('anon_client_uuid');

    try {
      // Build post content
      let postContent = content;

      if (postType === "event") {
        postContent = `📅 EVENT: ${title}\n\nStart: ${eventDetails.date} at ${eventDetails.startTime}\nEnd: ${eventDetails.endTime || "TBD"}\nLocation: ${eventDetails.location || "TBD"}\n\n${content}`;
      } else if (postType === "study_group") {
        postContent = `👥 STUDY GROUP: ${title}\n\nSubject: ${studyGroupDetails.subject}\nMax Members: ${studyGroupDetails.maxMembers}\n\n${content}`;
      }

      // Upload images if any
      let imageUrls = [];
      if (images.length > 0) {
        try {
          imageUrls = await uploadImages(images);
        } catch (uploadErr) {
          // If upload fails, continue without images
          console.error('Image upload failed:', uploadErr);
          setError(`Some images couldn't be uploaded: ${uploadErr.message}. Post will be created without images.`);
          // Clear error after 3 seconds and continue
          setTimeout(() => setError(""), 3000);
        }
      }

      // Get current user if authenticated
      const { data: { user } } = await supabase.auth.getUser();

      // Build post data
      const postData = {
        text: postContent,
        post_type: postType,
        user_id: user ? user.id : null,
        client_id: clientId,
      };

      // Add images if any were uploaded
      if (imageUrls.length > 0) {
        postData.images = imageUrls;
      }

      // Insert post
      const { data, error: insertError } = await supabase
        .from("feed_posts")
        .insert([postData])
        .select();

      if (insertError) {
        // If we get a column error, try without the problematic column
        if (insertError.message && insertError.message.includes("images")) {
          // images column might not exist, try without it
          const fallbackData = {
            text: postContent + (imageUrls.length > 0 ? `\n\n[Images: ${imageUrls.join(', ')}]` : ''),
            post_type: postType,
            user_id: user ? user.id : null,
            client_id: clientId,
          };

          const { error: fallbackError } = await supabase
            .from("feed_posts")
            .insert([fallbackData])
            .select();

          if (fallbackError) throw fallbackError;
        } else if (insertError.message && insertError.message.includes("post_type")) {
          // Try without post_type
          const fallbackData = {
            text: postContent + (imageUrls.length > 0 ? `\n\n[Images: ${imageUrls.join(', ')}]` : ''),
            user_id: clientId,
          };

          const { error: fallbackError } = await supabase
            .from("feed_posts")
            .insert([fallbackData])
            .select();

          if (fallbackError) throw fallbackError;
        } else {
          throw insertError;
        }
      }

      // Cleanup preview URLs
      images.forEach(img => revokePreviewUrl(img.preview));

      // Reset form
      setContent("");
      setTitle("");
      setImages([]);
      setPostType("generic");
      setEventDetails({ date: "", startTime: "", endTime: "", location: "" });
      setStudyGroupDetails({ subject: "", maxMembers: 5 });

      // Navigate back to feed
      navigate("/feed");
    } catch (err) {
      setError(err.message || "Failed to create post. Please try again.");
      console.error("Post creation error:", err);
    } finally {
      setIsLoading(false);
      setUploadProgress(0);
    }
  };

  const handleImagesChange = (newImages) => {
    // Revoke old preview URLs that are no longer in the new array
    images.forEach(oldImg => {
      if (!newImages.find(newImg => newImg.id === oldImg.id)) {
        revokePreviewUrl(oldImg.preview);
      }
    });
    setImages(newImages);
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Create a Post</h1>

      {/* Auth Check UI */}
      {authLoading ? (
        <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-secondary)" }}>
          Loading authentication status...
        </div>
      ) : !session ? (
        <div style={{
          textAlign: "center",
          padding: "40px 20px",
          backgroundColor: "var(--bg-secondary)",
          borderRadius: "12px",
          border: "1px solid var(--border-color)"
        }}>
          <h3>Authentication Required</h3>
          <p style={{ marginBottom: "20px", color: "var(--text-secondary)" }}>
            You must be signed in to create a post.
          </p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
            <button
              onClick={() => navigate("/profile")} // Assuming profile page has login
              style={styles.submitButton}
            >
              Go to Sign In
            </button>
            <button
              onClick={() => navigate("/feed")}
              style={{ ...styles.cancelButton, flex: "0 0 auto", width: "auto" }}
            >
              Back to Feed
            </button>
          </div>
        </div>
      ) : (
        <>
          {error && <div style={styles.errorMessage}>{error}</div>}

          {/* Post Type Selector */}
          <div style={styles.postTypeSelector}>
            {[
              { id: "generic", label: "Post", emoji: "💬" },
              { id: "event", label: "Event", emoji: "📅" },
              { id: "study_group", label: "Study Group", emoji: "👥" },
            ].map((type) => (
              <button
                key={type.id}
                style={{
                  ...styles.postTypeButton,
                  ...(postType === type.id ? styles.postTypeButtonActive : {}),
                }}
                onClick={() => setPostType(type.id)}
                onMouseOver={(e) => {
                  if (postType !== type.id) {
                    e.target.style.borderColor = "#007bff";
                  }
                }}
                onMouseOut={(e) => {
                  if (postType !== type.id) {
                    e.target.style.borderColor = "#ccc";
                  }
                }}
              >
                {type.emoji} {type.label}
              </button>
            ))}
          </div>

          {/* Chat Box */}
          <form onSubmit={handleSubmit} style={styles.chatBox}>
            {/* Image Upload Component */}
            <ImageUpload
              images={images}
              onImagesChange={handleImagesChange}
              disabled={isLoading}
            />

            {/* Upload Progress */}
            {isLoading && uploadProgress > 0 && (
              <div style={styles.formGroup}>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Uploading images... {uploadProgress}%
                </div>
                <div style={styles.progressBar}>
                  <div
                    style={{
                      ...styles.progressFill,
                      width: `${uploadProgress}%`
                    }}
                  />
                </div>
              </div>
            )}

            {/* Event Fields */}
            {postType === "event" && (
              <>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Event Title *</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Study Session at Library"
                    style={styles.input}
                  />
                </div>

                <div style={styles.twoColumnLayout}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Date *</label>
                    <input
                      type="date"
                      value={eventDetails.date}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, date: e.target.value })
                      }
                      style={styles.input}
                    />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Start Time *</label>
                    <input
                      type="time"
                      value={eventDetails.startTime}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, startTime: e.target.value })
                      }
                      style={styles.input}
                    />
                  </div>
                </div>

                <div style={styles.twoColumnLayout}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>End Time</label>
                    <input
                      type="time"
                      value={eventDetails.endTime}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, endTime: e.target.value })
                      }
                      style={styles.input}
                    />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Location</label>
                    <input
                      type="text"
                      value={eventDetails.location}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, location: e.target.value })
                      }
                      placeholder="e.g., Homer Babbidge Library Room 205"
                      style={styles.input}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Study Group Fields */}
            {postType === "study_group" && (
              <>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Group Name *</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Calculus II Study Group"
                    style={styles.input}
                  />
                </div>

                <div style={styles.twoColumnLayout}>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Subject/Topic *</label>
                    <input
                      type="text"
                      value={studyGroupDetails.subject}
                      onChange={(e) =>
                        setStudyGroupDetails({
                          ...studyGroupDetails,
                          subject: e.target.value,
                        })
                      }
                      placeholder="e.g., Calculus II"
                      style={styles.input}
                    />
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Max Members</label>
                    <input
                      type="number"
                      min="2"
                      max="20"
                      value={studyGroupDetails.maxMembers}
                      onChange={(e) =>
                        setStudyGroupDetails({
                          ...studyGroupDetails,
                          maxMembers: parseInt(e.target.value),
                        })
                      }
                      style={styles.input}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Content Textarea */}
            <div style={styles.formGroup}>
              <label style={styles.label}>
                {postType === "event"
                  ? "Event Details & Description *"
                  : postType === "study_group"
                    ? "About Your Study Group *"
                    : "What's on your mind? *"}
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share your thoughts, details, or ask a question..."
                style={styles.textarea}
              />
            </div>

            {/* Buttons */}
            <div style={styles.buttonGroup}>
              <button
                type="submit"
                style={{
                  ...styles.submitButton,
                  ...(content.trim() ? styles.submitButtonEnabled : {}),
                }}
                disabled={!content.trim() || isLoading}
                onMouseOver={(e) => {
                  if (content.trim() && !isLoading) {
                    e.target.style.backgroundColor = "#0056b3";
                  }
                }}
                onMouseOut={(e) => {
                  e.target.style.backgroundColor = "#007bff";
                }}
              >
                {isLoading ? (uploadProgress > 0 ? "Uploading..." : "Posting...") : "Post"}
              </button>
              <button
                type="button"
                style={styles.cancelButton}
                onClick={() => navigate("/feed")}
                onMouseOver={(e) => {
                  e.target.style.backgroundColor = "#5a6268";
                }}
                onMouseOut={(e) => {
                  e.target.style.backgroundColor = "#6c757d";
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}