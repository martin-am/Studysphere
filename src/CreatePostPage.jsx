// src/CreatePostPage.jsx
import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "./supabaseClient";
import { checkProfanity } from "./utils/profanityFilter";
const { data: { user } } = await supabase.auth.getUser();

export default function CreatePostPage() {
  const navigate = useNavigate();
  const [postType, setPostType] = useState("generic");
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showSignInModal, setShowSignInModal] = useState(false);
  const fileInputRef = useRef(null);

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
    fileInput: {
      padding: "10px 12px",
      border: "1px solid #ccc",
      borderRadius: "6px",
    },
    imagePreviews: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))",
      gap: "10px",
      marginTop: "10px",
    },
    imagePreview: {
      position: "relative",
      width: "100%",
      paddingBottom: "100%",
      overflow: "hidden",
      borderRadius: "6px",
      backgroundColor: "#e0e0e0",
    },
    imagePreviewImg: {
      position: "absolute",
      top: 0,
      left: 0,
      width: "100%",
      height: "100%",
      objectFit: "cover",
    },
    removeImageButton: {
      position: "absolute",
      top: "4px",
      right: "4px",
      backgroundColor: "#dc3545",
      color: "white",
      border: "none",
      borderRadius: "50%",
      width: "24px",
      height: "24px",
      cursor: "pointer",
      fontSize: "14px",
      fontWeight: "bold",
    },
    signInMessage: {
      backgroundColor: "#e7f3ff",
      border: "1px solid #b3d9ff",
      borderRadius: "6px",
      padding: "12px",
      color: "#004085",
      fontSize: "14px",
      marginBottom: "16px",
    },
    signInButton: {
      padding: "10px 16px",
      backgroundColor: "#0056b3",
      color: "white",
      border: "none",
      borderRadius: "6px",
      cursor: "pointer",
      fontSize: "14px",
      fontWeight: "600",
      marginRight: "8px",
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
    successMessage: {
      color: "#155724",
      backgroundColor: "#d4edda",
      border: "1px solid #c3e6cb",
      padding: "12px",
      borderRadius: "6px",
      marginBottom: "16px",
    },
    twoColumnLayout: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: "12px",
    },
    imageUploadButton: {
      width: "60px",
      height: "60px",
      borderRadius: "50%",
      backgroundColor: "#007bff",
      color: "white",
      border: "none",
      cursor: "pointer",
      fontSize: "28px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transition: "all 0.2s ease",
      boxShadow: "0 2px 8px rgba(0, 123, 255, 0.3)",
    },
    hiddenFileInput: {
      display: "none",
    },
  };

  const handleImageUploadClick = () => {
    if (!isSignedIn) {
      setShowSignInModal(true);
      return;
    }
    // Trigger hidden file input
    fileInputRef.current?.click();
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages((prev) => [...prev, file]);
        setImagePreviews((prev) => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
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
    const clientId = localStorage.getItem('anon_client_uuid');

    try {
      // Build post content
      let postContent = content;
      let postTitle = title;

      if (postType === "event") {
        postContent = `📅 EVENT: ${title}\n\nStart: ${eventDetails.date} at ${eventDetails.startTime}\nEnd: ${eventDetails.endTime || "TBD"}\nLocation: ${eventDetails.location || "TBD"}\n\n${content}`;
      } else if (postType === "study_group") {
        postContent = `👥 STUDY GROUP: ${title}\n\nSubject: ${studyGroupDetails.subject}\nMax Members: ${studyGroupDetails.maxMembers}\n\n${content}`;
      }

      // Upload images if any (would require user to be signed in)
      let imageUrls = [];
      if (images.length > 0 && !isSignedIn) {
        setError("You must be signed in to upload images");
        setIsLoading(false);
        return;
      }

      // For now, we'll just add image info to the post text
      // In production, you'd upload to Supabase storage
      if (images.length > 0) {
        postContent += `\n\n[Contains ${images.length} image(s)]`;
      }

      // Insert post
      // Build insert object - only include post_type if column exists
      const postData = {
        text: postContent,
      };

      // Try to include post_type if the column exists
      // If column doesn't exist, it will be silently ignored
      try {
        const { data, error: insertError } = await supabase
          .from("feed_posts")
          .insert([
            {
              text: postContent,
              post_type: postType,
              user_id: user ? user.id : null,
              client_id: clientId,
            },
          ])
          .select();

        if (insertError) {
          // If we get a "column does not exist" error, try without post_type
          if (insertError.message && insertError.message.includes("post_type")) {
            const { data: data2, error: insertError2 } = await supabase
              .from("feed_posts")
              .insert([
                {
                  text: postContent,
                  user_id: clientId,
                },
              ])
              .select();

            if (insertError2) {
              throw insertError2;
            }

            // Show info message that post was created but post_type not available
            console.info("Post created! Note: post_type column not yet in database. See SUPABASE_SETUP.md to add it.");
          } else {
            throw insertError;
          }
        }
      } catch (err) {
        // If first attempt failed and wasn't about post_type, try without it
        if (err.message && err.message.includes("post_type")) {
          const { data: data2, error: insertError2 } = await supabase
            .from("feed_posts")
            .insert([
              {
                text: postContent,
                user_id: clientId,
              },
            ])
            .select();

          if (insertError2) {
            throw insertError2;
          }
        } else {
          throw err;
        }
      }

      // Reset form
      setContent("");
      setTitle("");
      setImages([]);
      setImagePreviews([]);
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
    }
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Create a Post</h1>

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
            {type.label}
          </button>
        ))}
      </div>

      {/* Chat Box */}
      <form onSubmit={handleSubmit} style={styles.chatBox}>
        {/* Image Upload Button (Plus Sign Replaced) */}
        {imagePreviews.length === 0 && (
          <div style={{ marginBottom: "16px" }}>
            <button
              type="button"
              style={styles.imageUploadButton}
              onClick={handleImageUploadClick}
              onMouseOver={(e) => {
                e.target.style.backgroundColor = "#0056b3";
                e.target.style.boxShadow = "0 4px 12px rgba(0, 123, 255, 0.5)";
              }}
              onMouseOut={(e) => {
                e.target.style.backgroundColor = "#007bff";
                e.target.style.boxShadow = "0 2px 8px rgba(0, 123, 255, 0.3)";
              }}
              title="Add image to your post"
            >
              <img 
                src="https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PostIcon.png" 
                alt="Add Image" 
                style={{ width: "32px", height: "32px", objectFit: "contain" }} 
              />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageSelect}
              style={styles.hiddenFileInput}
            />
          </div>
        )}

        {/* Image Previews */}
        {imagePreviews.length > 0 && (
          <div>
            <div style={{ marginBottom: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <p style={{ color: "#666", fontSize: "14px", margin: 0 }}>{imagePreviews.length} image{imagePreviews.length > 1 ? "s" : ""} attached</p>
              <button
                type="button"
                style={{
                  ...styles.imageUploadButton,
                  width: "40px",
                  height: "40px",
                  fontSize: "18px",
                }}
                onClick={handleImageUploadClick}
                onMouseOver={(e) => {
                  e.target.style.backgroundColor = "#0056b3";
                  e.target.style.boxShadow = "0 4px 12px rgba(0, 123, 255, 0.5)";
                }}
                onMouseOut={(e) => {
                  e.target.style.backgroundColor = "#007bff";
                  e.target.style.boxShadow = "0 2px 8px rgba(0, 123, 255, 0.3)";
                }}
                title="Add more images"
              >
                <img 
                  src="https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PostIcon.png" 
                  alt="Add More" 
                  style={{ width: "22px", height: "22px", objectFit: "contain" }} 
                />
              </button>
            </div>
            <div style={styles.imagePreviews}>
              {imagePreviews.map((preview, index) => (
                <div key={index} style={styles.imagePreview}>
                  <img src={preview} alt="preview" style={styles.imagePreviewImg} />
                  <button
                    type="button"
                    style={styles.removeImageButton}
                    onClick={() => handleRemoveImage(index)}
                  >
                    ✕
                  </button>
                </div>
              ))}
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
            {isLoading ? "Posting..." : "Post"}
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

      {/* Sign-In Required Modal */}
      {showSignInModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 3000,
            paddingTop: "60px",
          }}
          onClick={() => setShowSignInModal(false)}
        >
          <div
            style={{
              backgroundColor: "white",
              borderRadius: "12px",
              padding: "30px",
              maxWidth: "400px",
              width: "90%",
              boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
              textAlign: "center",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: "22px", fontWeight: "bold", color: "#333", marginBottom: "10px" }}>
              Sign In Required
            </h2>
            <p style={{ fontSize: "14px", color: "#666", marginBottom: "20px", lineHeight: "1.6" }}>
              You need to sign in to upload images with your posts.
            </p>
            <p style={{ fontSize: "13px", color: "#999", marginBottom: "25px" }}>
              Image uploads are restricted to authenticated users for security and data management purposes.
            </p>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => setShowSignInModal(false)}
                style={{
                  flex: 1,
                  padding: "12px",
                  backgroundColor: "#6c757d",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "14px",
                  fontWeight: "600",
                }}
                onMouseOver={(e) => (e.target.style.backgroundColor = "#5a6268")}
                onMouseOut={(e) => (e.target.style.backgroundColor = "#6c757d")}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowSignInModal(false);
                  // In future, implement actual sign-in functionality
                  alert("Sign-in functionality coming soon!");
                }}
                style={{
                  flex: 1,
                  padding: "12px",
                  backgroundColor: "#007bff",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "14px",
                  fontWeight: "600",
                }}
                onMouseOver={(e) => (e.target.style.backgroundColor = "#0056b3")}
                onMouseOut={(e) => (e.target.style.backgroundColor = "#007bff")}
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}