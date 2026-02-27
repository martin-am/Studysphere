// src/CreatePostModal.jsx
import { useState } from "react";
import { supabase } from "../../../supabaseClient";
import { checkProfanity } from "../../../utils/profanityFilter";

export default function CreatePostModal({ isOpen, onClose, onPostCreated }) {
  const [postType, setPostType] = useState(null); // null, "event", "study_group", or "generic"
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [eventDetails, setEventDetails] = useState({
    date: "",
    time: "",
    location: "",
  });
  const [studyGroupDetails, setStudyGroupDetails] = useState({
    subject: "",
    maxMembers: 5,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const modalOverlayStyle = {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    display: isOpen ? "flex" : "none",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 3000,
    paddingTop: "60px", // Account for header
  };

  const modalStyle = {
    backgroundColor: "white",
    borderRadius: "12px",
    padding: "30px",
    maxWidth: "500px",
    width: "90%",
    maxHeight: "80vh",
    overflowY: "auto",
    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
  };

  const titleStyle = {
    fontSize: "24px",
    fontWeight: "bold",
    color: "#330",
    marginBottom: "20px",
  };

  const optionButtonStyle = {
    width: "100%",
    padding: "15px",
    marginBottom: "10px",
    border: "2px solid #e0e0e0",
    borderRadius: "8px",
    backgroundColor: "white",
    cursor: "pointer",
    fontSize: "16px",
    fontWeight: "600",
    transition: "all 0.3s ease",
  };

  const optionButtonSelectedStyle = {
    ...optionButtonStyle,
    borderColor: "#007bff",
    backgroundColor: "#e7f3ff",
    color: "#007bff",
  };

  const formGroupStyle = {
    marginBottom: "15px",
  };

  const labelStyle = {
    display: "block",
    fontSize: "14px",
    fontWeight: "600",
    color: "#333",
    marginBottom: "8px",
  };

  const inputStyle = {
    width: "100%",
    padding: "10px",
    border: "1px solid #ccc",
    borderRadius: "6px",
    fontSize: "16px",
    boxSizing: "border-box",
  };

  const textareaStyle = {
    ...inputStyle,
    minHeight: "120px",
    fontFamily: "Arial, sans-serif",
    resize: "vertical",
  };

  const buttonGroupStyle = {
    display: "flex",
    gap: "10px",
    marginTop: "20px",
  };

  const submitButtonStyle = {
    flex: 1,
    padding: "12px",
    backgroundColor: "#007bff",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "16px",
    fontWeight: "600",
  };

  const cancelButtonStyle = {
    flex: 1,
    padding: "12px",
    backgroundColor: "#6c757d",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "16px",
    fontWeight: "600",
  };

  const errorStyle = {
    color: "#dc3545",
    fontSize: "14px",
    marginBottom: "10px",
    padding: "10px",
    backgroundColor: "#f8d7da",
    borderRadius: "6px",
    border: "1px solid #f5c6cb",
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!postType) {
      setError("Please select a post type");
      return;
    }

    let postContent = content;
    let postTitle = title;

    if (postType === "event") {
      if (!title || !content || !eventDetails.date || !eventDetails.time) {
        setError("Please fill in all required fields");
        return;
      }
      postContent = `${title}\n\nDate: ${eventDetails.date}\nTime: ${eventDetails.time}\nLocation: ${eventDetails.location}\n\nDetails: ${content}`;
    } else if (postType === "study_group") {
      if (!title || !content || !studyGroupDetails.subject) {
        setError("Please fill in all required fields");
        return;
      }
      postContent = `${title}\n\nSubject: ${studyGroupDetails.subject}\nMax Members: ${studyGroupDetails.maxMembers}\n\nAbout: ${content}`;
    } else if (postType === "generic" && !content) {
      setError("Please enter some content");
      return;
    }

    // Check for profanity
    const { isHarmful, cleanedText } = checkProfanity(postContent);

    if (isHarmful) {
      setError(
        "Your post contains inappropriate language. Please revise and try again."
      );
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      // Try to insert with post_type first
      let insertError = null;

      const insertResult = await supabase.from("feed_posts").insert([
        {
          text: cleanedText,
          post_type: postType,
          user_id: null, // Keep this null for anonymous posts
          client_id: clientId,
        },
      ]);

      if (insertResult.error) {
        // If we get a "column does not exist" error, try without post_type
        if (insertResult.error.message && insertResult.error.message.includes("post_type")) {
          const retryResult = await supabase.from("feed_posts").insert([
            {
              text: cleanedText,
              user_id: clientId,
            },
          ]);

          if (retryResult.error) {
            throw retryResult.error;
          }
        } else {
          throw insertResult.error;
        }
      }

      setContent("");
      setTitle("");
      setPostType(null);
      setEventDetails({ date: "", time: "", location: "" });
      setStudyGroupDetails({ subject: "", maxMembers: 5 });

      if (onPostCreated) {
        onPostCreated();
      }

      onClose();
    } catch (err) {
      setError(err.message || "Failed to create post. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setPostType(null);
    setContent("");
    setTitle("");
    setError("");
    onClose();
  };

  return (
    <div style={modalOverlayStyle} onClick={handleClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        {!postType ? (
          <>
            <h2 style={titleStyle}>Create a Post</h2>
            <p style={{ color: "#666", marginBottom: "20px" }}>
              What would you like to share?
            </p>

            <button
              style={optionButtonStyle}
              onClick={() => setPostType("event")}
              onMouseOver={(e) =>
                (e.target.style.borderColor = "#007bff")
              }
              onMouseOut={(e) =>
                (e.target.style.borderColor = "#e0e0e0")
              }
            >
              📅 Add Event
            </button>

            <button
              style={optionButtonStyle}
              onClick={() => setPostType("study_group")}
              onMouseOver={(e) =>
                (e.target.style.borderColor = "#007bff")
              }
              onMouseOut={(e) =>
                (e.target.style.borderColor = "#e0e0e0")
              }
            >
              👥 Create Study Group
            </button>

            <button
              style={optionButtonStyle}
              onClick={() => setPostType("generic")}
              onMouseOver={(e) =>
                (e.target.style.borderColor = "#007bff")
              }
              onMouseOut={(e) =>
                (e.target.style.borderColor = "#e0e0e0")
              }
            >
              💬 Generic Post
            </button>

            <button style={cancelButtonStyle} onClick={handleClose}>
              Close
            </button>
          </>
        ) : (
          <>
            <h2 style={titleStyle}>
              {postType === "event"
                ? "📅 Add Event"
                : postType === "study_group"
                ? "👥 Create Study Group"
                : "💬 Write a Post"}
            </h2>

            {error && <div style={errorStyle}>{error}</div>}

            <form onSubmit={handleSubmit}>
              {(postType === "event" || postType === "study_group") && (
                <div style={formGroupStyle}>
                  <label style={labelStyle}>Title *</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter title"
                    style={inputStyle}
                    disabled={isLoading}
                  />
                </div>
              )}

              {postType === "event" && (
                <>
                  <div style={formGroupStyle}>
                    <label style={labelStyle}>Date *</label>
                    <input
                      type="date"
                      value={eventDetails.date}
                      onChange={(e) =>
                        setEventDetails({
                          ...eventDetails,
                          date: e.target.value,
                        })
                      }
                      style={inputStyle}
                      disabled={isLoading}
                    />
                  </div>

                  <div style={formGroupStyle}>
                    <label style={labelStyle}>Time *</label>
                    <input
                      type="time"
                      value={eventDetails.time}
                      onChange={(e) =>
                        setEventDetails({
                          ...eventDetails,
                          time: e.target.value,
                        })
                      }
                      style={inputStyle}
                      disabled={isLoading}
                    />
                  </div>

                  <div style={formGroupStyle}>
                    <label style={labelStyle}>Location</label>
                    <input
                      type="text"
                      value={eventDetails.location}
                      onChange={(e) =>
                        setEventDetails({
                          ...eventDetails,
                          location: e.target.value,
                        })
                      }
                      placeholder="e.g., Library Room 205"
                      style={inputStyle}
                      disabled={isLoading}
                    />
                  </div>
                </>
              )}

              {postType === "study_group" && (
                <>
                  <div style={formGroupStyle}>
                    <label style={labelStyle}>Subject/Topic *</label>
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
                      style={inputStyle}
                      disabled={isLoading}
                    />
                  </div>

                  <div style={formGroupStyle}>
                    <label style={labelStyle}>Max Members</label>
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
                      style={inputStyle}
                      disabled={isLoading}
                    />
                  </div>
                </>
              )}

              <div style={formGroupStyle}>
                <label style={labelStyle}>
                  {postType === "event"
                    ? "Event Details *"
                    : postType === "study_group"
                    ? "About Your Study Group *"
                    : "What's on your mind? *"}
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Enter your message here..."
                  style={textareaStyle}
                  disabled={isLoading}
                />
              </div>

              <div style={buttonGroupStyle}>
                <button
                  type="submit"
                  style={submitButtonStyle}
                  disabled={isLoading}
                  onMouseOver={(e) =>
                    !isLoading && (e.target.style.backgroundColor = "#0056b3")
                  }
                  onMouseOut={(e) =>
                    (e.target.style.backgroundColor = "#007bff")
                  }
                >
                  {isLoading ? "Posting..." : "Post"}
                </button>
                <button
                  type="button"
                  style={cancelButtonStyle}
                  onClick={() => setPostType(null)}
                  disabled={isLoading}
                  onMouseOver={(e) =>
                    !isLoading && (e.target.style.backgroundColor = "#5a6268")
                  }
                  onMouseOut={(e) =>
                    (e.target.style.backgroundColor = "#6c757d")
                  }
                >
                  Back
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
