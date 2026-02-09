// src/CreatePostPage.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "./supabaseClient";
import { checkProfanity } from "./utils/profanityFilter";
import { compressImage, generateUniqueFilename, revokePreviewUrl } from "./utils/imageUtils";
import ImageUpload from "./components/ImageUpload";
import SignInModal from "./components/SignInModal";
import './CreatePost.css'; // Import the new CSS
import AmenityIcon from './components/AmenityIcon';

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
  const [showSignInModal, setShowSignInModal] = useState(false);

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
      } else if (postType === "generic" && title.trim()) {
        // Prepend title for generic posts if it exists
        postContent = `**${title.trim()}**\n\n${content}`;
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
        // [Existing fallback logic for data structure errors]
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
    <div className="create-post-container">
      <h1 className="create-post-title">Create a Post</h1>

      {/* Auth Check UI */}
      {authLoading ? (
        <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-secondary)" }}>
          Loading status...
        </div>
      ) : !session ? (
        <div className="auth-card">
          <div style={{ marginBottom: "16px", display: 'flex', justifyContent: 'center', color: 'var(--text-primary)' }}>
            <AmenityIcon type="lock" size={64} />
          </div>
          <h3>Authentication Required</h3>
          <p>
            You must be signed in to contribute to StudySphere. <br />
            Join the community to share updates, events, and find study buddies!
          </p>
          <div className="auth-actions">
            <button
              onClick={() => setShowSignInModal(true)}
              className="btn-primary"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate("/feed")}
              className="btn-secondary"
            >
              Back to Feed
            </button>
          </div>

          <SignInModal
            isOpen={showSignInModal}
            onClose={() => setShowSignInModal(false)}
            onSuccess={() => setShowSignInModal(false)}
          />
        </div>
      ) : (
        <>
          {error && <div className="cp-error">{error}</div>}

          {/* Post Type Selector */}
          <div className="cp-type-selector">
            {[
              { id: "generic", label: "Post", iconType: "chat" },
              { id: "event", label: "Event", iconType: "event" },
              { id: "study_group", label: "Study Group", iconType: "study_group" },
            ].map((type) => (
              <button
                key={type.id}
                className={`cp-type-btn ${postType === type.id ? 'active' : ''}`}
                onClick={() => setPostType(type.id)}
              >
                <span><AmenityIcon type={type.iconType} size={20} /></span>
                {type.label}
              </button>
            ))}
          </div>

          {/* Chat Box / Form */}
          <form onSubmit={handleSubmit} className="cp-form">

            {/* Image Upload Component */}
            <ImageUpload
              images={images}
              onImagesChange={handleImagesChange}
              disabled={isLoading}
            />

            {/* Upload Progress */}
            {isLoading && uploadProgress > 0 && (
              <div className="upload-progress-container">
                <div className="progress-label">
                  Uploading images... {uploadProgress}%
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Event Fields */}
            {postType === "event" && (
              <>
                <div className="cp-form-group">
                  <label className="cp-label">Event Title *</label>
                  <input
                    type="text"
                    className="cp-input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Study Session at Library"
                  />
                </div>

                <div className="cp-grid-2">
                  <div className="cp-form-group">
                    <label className="cp-label">Date *</label>
                    <input
                      type="date"
                      className="cp-input"
                      value={eventDetails.date}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, date: e.target.value })
                      }
                    />
                  </div>
                  <div className="cp-form-group">
                    <label className="cp-label">Start Time *</label>
                    <input
                      type="time"
                      className="cp-input"
                      value={eventDetails.startTime}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, startTime: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="cp-grid-2">
                  <div className="cp-form-group">
                    <label className="cp-label">End Time</label>
                    <input
                      type="time"
                      className="cp-input"
                      value={eventDetails.endTime}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, endTime: e.target.value })
                      }
                    />
                  </div>
                  <div className="cp-form-group">
                    <label className="cp-label">Location</label>
                    <input
                      type="text"
                      className="cp-input"
                      value={eventDetails.location}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, location: e.target.value })
                      }
                      placeholder="e.g., HBL Room 205"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Study Group Fields */}
            {postType === "study_group" && (
              <>
                <div className="cp-form-group">
                  <label className="cp-label">Group Name *</label>
                  <input
                    type="text"
                    className="cp-input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Calculus II Study Group"
                  />
                </div>

                <div className="cp-grid-2">
                  <div className="cp-form-group">
                    <label className="cp-label">Subject/Topic *</label>
                    <input
                      type="text"
                      className="cp-input"
                      value={studyGroupDetails.subject}
                      onChange={(e) =>
                        setStudyGroupDetails({
                          ...studyGroupDetails,
                          subject: e.target.value,
                        })
                      }
                      placeholder="e.g., Calculus II"
                    />
                  </div>
                  <div className="cp-form-group">
                    <label className="cp-label">Max Members</label>
                    <input
                      type="number"
                      className="cp-input"
                      min="2"
                      max="20"
                      value={studyGroupDetails.maxMembers}
                      onChange={(e) =>
                        setStudyGroupDetails({
                          ...studyGroupDetails,
                          maxMembers: parseInt(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>
              </>
            )}

            {/* Generic Post Title (New) */}
            {postType === "generic" && (
              <div className="cp-form-group">
                <label className="cp-label">Post Title (Optional)</label>
                <input
                  type="text"
                  className="cp-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Give your post a title..."
                />
              </div>
            )}

            {/* Content Textarea */}
            <div className="cp-form-group">
              <label className="cp-label">
                {postType === "event"
                  ? "Event Details & Description *"
                  : postType === "study_group"
                    ? "About Your Study Group *"
                    : "Body Text *"}
              </label>
              <textarea
                className="cp-textarea"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share your thoughts, details, or ask a question..."
              />
            </div>

            {/* Buttons */}
            <div className="cp-actions">
              <button
                type="submit"
                className="btn-submit"
                disabled={!content.trim() || isLoading}
              >
                {isLoading ? (uploadProgress > 0 ? "Uploading..." : "Posting...") : "Post"}
              </button>
              <button
                type="button"
                className="btn-cancel"
                onClick={() => navigate("/feed")}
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