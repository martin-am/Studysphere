// src/CreatePostModal.jsx
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, Users, MessageSquare } from "lucide-react";
import { supabase } from "../../../supabaseClient";
import { checkProfanity } from "../../../utils/profanityFilter";
import { updateUserProfile, generateRandomUsername } from "../../../services/userService";
import { useEffect } from "react";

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
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Sync with Profile Logic
  useEffect(() => {
    const fetchProfileAndInit = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsInitialized(true);
        return;
      }

      // Fetch actual DB state first
      const { data: profile } = await supabase
        .from('users')
        .select('is_anonymous')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profile) {
        const dbAnon = profile.is_anonymous ?? true;
        setIsAnonymous(dbAnon);
        localStorage.setItem("isAnonymous", dbAnon.toString());
      }
      setIsInitialized(true);
    };

    fetchProfileAndInit();
  }, [isOpen]); // Re-fetch when modal opens to stay synced

  useEffect(() => {
    const syncWithProfile = async () => {
      if (!isInitialized) return;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const currentAnonStatus = localStorage.getItem("isAnonymous") === "true";
      if (isAnonymous === currentAnonStatus) return;

      // Update DB - only the is_anonymous flag
      await updateUserProfile(user.id, { is_anonymous: isAnonymous });
      localStorage.setItem("isAnonymous", isAnonymous.toString());
      // Trigger a storage event for other tabs to see (like ProfilePage)
      window.dispatchEvent(new Event('storage'));
    };

    syncWithProfile();
  }, [isAnonymous, isInitialized]);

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
      postContent = `${title} \n\nDate: ${eventDetails.date} \nTime: ${eventDetails.time} \nLocation: ${eventDetails.location} \n\nDetails: ${content} `;
    } else if (postType === "study_group") {
      if (!title || !content || !studyGroupDetails.subject) {
        setError("Please fill in all required fields");
        return;
      }
      postContent = `${title} \n\nSubject: ${studyGroupDetails.subject} \nMax Members: ${studyGroupDetails.maxMembers} \n\nAbout: ${content} `;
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

      const { data: { user } } = await supabase.auth.getUser();

      const insertResult = await supabase.from("feed_posts").insert([
        {
          text: cleanedText,
          post_type: postType,
          user_id: user ? user.id : null,
          is_anonymous: isAnonymous,
          client_id: clientId,
        },
      ]);

      if (insertResult.error) {
        // If we get a "column does not exist" error, try without post_type
        if (insertResult.error.message && insertResult.error.message.includes("post_type")) {
          const retryResult = await supabase.from("feed_posts").insert([
            {
              text: cleanedText,
              user_id: user ? user.id : clientId,
              is_anonymous: isAnonymous,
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
              className={`type - btn ${postType === "event" ? "active" : ""} `}
              onClick={() => setPostType("event")}
              style={{ display: "flex", alignItems: "center", gap: "8px" }}
            >
              <Calendar size={18} /> Add Event
            </button>

            <button
              className={`type - btn ${postType === "study_group" ? "active" : ""} `}
              onClick={() => setPostType("study_group")}
              style={{ display: "flex", alignItems: "center", gap: "8px" }}
            >
              <Users size={18} /> Create Study Group
            </button>

            <button
              className={`type - btn ${postType === "generic" ? "active" : ""} `}
              onClick={() => setPostType("generic")}
              style={{ display: "flex", alignItems: "center", gap: "8px" }}
            >
              <MessageSquare size={18} /> Generic Post
            </button>

            <button style={cancelButtonStyle} onClick={handleClose}>
              Close
            </button>
          </>
        ) : (
          <>
            <h2 style={titleStyle}>
              {postType === "event"
                ? "Add Event"
                : postType === "study_group"
                  ? "Create Study Group"
                  : "Write a Post"}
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

              {/* Anonymous Toggle */}
              <div style={formGroupStyle}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px", backgroundColor: "#f8f9fa", borderRadius: "8px", border: "1px solid #e9ecef" }}>
                  <div 
                    onClick={() => setIsAnonymous(!isAnonymous)}
                    style={{
                      width: "40px",
                      height: "20px",
                      backgroundColor: isAnonymous ? "#007bff" : "#ccc",
                      borderRadius: "10px",
                      position: "relative",
                      cursor: "pointer",
                      transition: "all 0.3s ease",
                    }}
                  >
                    <div style={{
                      position: "absolute",
                      top: "2px",
                      left: isAnonymous ? "22px" : "2px",
                      width: "14px",
                      height: "14px",
                      backgroundColor: "white",
                      borderRadius: "50%",
                      transition: "all 0.3s ease",
                    }} />
                  </div>
                  <span style={{ fontSize: "14px", fontWeight: "600", color: "#495057" }}>
                    Post Anonymously
                  </span>
                </div>
                <p style={{ fontSize: "11px", color: "#6c757d", marginTop: "5px", marginLeft: "5px" }}>
                  {isAnonymous 
                    ? "Your post will appear as 'Anonymous User'. This will also update your profile setting." 
                    : "Your post will show your username. This will also update your profile setting."}
                </p>
              </div>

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