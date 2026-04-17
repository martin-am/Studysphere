// src/pages/ProfilePage.jsx
import { useState, useEffect, useRef } from "react";
import { Settings, UserRound, List, LayoutGrid, Grid3X3, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useTheme } from "../ThemeContext";
import { signOut, getCurrentUser, onAuthStateChange, getAppClientIdSync } from "../services/authService";
import { useFavorites } from "../features/spots/hooks/useFavorites";
import { useSpots } from "../features/spots/context/SpotsContext";
import NotificationList from "../features/profile/components/NotificationList";
import SpotCard from "../features/spots/components/SpotCard";
import CalendarTab from "../features/profile/components/CalendarTab";
import FeedCard from "../features/feed/components/FeedCard";
import { getUserProfile, updateUserProfile, isUsernameUnique, generateRandomUsername } from "../services/userService";
import SignInModal from "../components/SignInModal";
import "../features/spots/Spots.css";
import "./ProfilePage.css";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [preferences, setPreferences] = useState({
    theme: "light",
    notifications: true,
  });
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [email, setEmail] = useState("");
  const [profileError, setProfileError] = useState("");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const { favorites, toggleFavorite, loading: favLoading } = useFavorites();
  const { spots: studySpots } = useSpots(); // Use context data
  const [username, setUsername] = useState("Anonymous User");
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [tempUsername, setTempUsername] = useState("");
  const [profilePicture, setProfilePicture] = useState(0);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(() => {
    return localStorage.getItem("isAnonymous") === "false" ? false : true;
  });
  const [usernameError, setUsernameError] = useState("");
  const [userPosts, setUserPosts] = useState([]);
  const [upvotedPosts, setUpvotedPosts] = useState([]);
  const [supportType, setSupportType] = useState("bug");
  const [supportSubject, setSupportSubject] = useState("");
  const [supportDetails, setSupportDetails] = useState("");
  const [isSubmittingSupport, setIsSubmittingSupport] = useState(false);
  const [supportStatus, setSupportStatus] = useState({ type: "", message: "" }); // success | error
  const [activeTab, setActiveTab] = useState("favorites"); // feeds favorites, posts, votes
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('profileFavoritesViewMode') || 'list';
  });

  const tabsRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkTabScroll = () => {
    if (tabsRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = tabsRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(Math.ceil(scrollLeft + clientWidth) < scrollWidth - 1);
    }
  };

  useEffect(() => {
    // Check initial layout bounds
    checkTabScroll();
    const timeout = setTimeout(checkTabScroll, 100);
    window.addEventListener('resize', checkTabScroll);
    return () => {
      window.removeEventListener('resize', checkTabScroll);
      clearTimeout(timeout);
    };
  }, []);

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    localStorage.setItem('profileFavoritesViewMode', mode);
  };

  useEffect(() => {
    // Load preferences from localStorage
    const savedPreferences = localStorage.getItem("userPreferences");
    if (savedPreferences) {
      setPreferences(JSON.parse(savedPreferences));
    }

    // Load username and profile picture
    const savedUsername = localStorage.getItem("username");
    if (savedUsername) {
      setUsername(savedUsername);
    }
    const savedProfilePicture = localStorage.getItem("profilePicture");
    if (savedProfilePicture) {
      setProfilePicture(parseInt(savedProfilePicture, 10));
    }

    const syncProfileForUser = async (authUser) => {
      setUser(authUser);

      if (!authUser) {
        // Force fully anonymous mode when not signed in
        setUsername("Anonymous User");
        setIsAnonymous(true);
        setEmail("");
        return;
      }

      // Load profile from database
      const profile = await getUserProfile(authUser.id);
      if (profile) {
        const dbAnonState = profile.is_anonymous ?? true;
        setIsAnonymous(dbAnonState);

        if (profile.display_name) {
          setUsername(profile.display_name);
          localStorage.setItem("userUuid", authUser.id);
          localStorage.setItem("username", profile.display_name);
        } else {
          // DB has no name, check localStorage but VERIFY UUID
          const savedUuid = localStorage.getItem("userUuid");
          const savedUsername = localStorage.getItem("username");

          if (savedUuid === authUser.id && savedUsername && savedUsername !== "Anonymous User") {
            setUsername(savedUsername);
            await updateUserProfile(authUser.id, { display_name: savedUsername });
          } else {
            // First time or no name, stay anonymous and generate a hidden name
            const randomName = await generateRandomUsername(authUser.id);
            setUsername(randomName);
            await updateUserProfile(authUser.id, { display_name: randomName, is_anonymous: true });
          }
        }

        if (profile.profile_picture_url) {
          setProfilePicture(parseInt(profile.profile_picture_url, 10) || 0);
        }

        if (profile.email) {
          setEmail(profile.email);
        } else if (authUser.email) {
          await updateUserProfile(authUser.id, { email: authUser.email });
          setEmail(authUser.email);
        }
      } else if (authUser.email) {
        // No profile at all, create one with a unique name but anonymous mode ON
        const randomName = await generateRandomUsername(authUser.id);
        await updateUserProfile(authUser.id, {
          email: authUser.email,
          display_name: randomName,
          is_anonymous: true
        });
        setEmail(authUser.email);
        setUsername(randomName);
        setIsAnonymous(true);
      }
    };

    // Check for existing user on mount
    const checkUser = async () => {
      const currentUser = await getCurrentUser();
      await syncProfileForUser(currentUser);
    };
    checkUser();

    // Listen to Auth State Changes
    const subscription = onAuthStateChange(async (event, session) => {
      const newUser = session?.user ?? null;
      await syncProfileForUser(newUser);

      if (!newUser) {
        // Clear sensitive local data and force anonymous mode on sign out
        localStorage.removeItem("userUuid");
      }
    });

    return () => {
      if (subscription && subscription.unsubscribe) {
        subscription.unsubscribe();
      }
    };
  }, []);

  // Fetch User Posts
  useEffect(() => {
    const fetchUserPosts = async () => {
      if (!user) return;
      try {
        const { data, error } = await supabase
          .from('feed_posts')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        
        // Transform to include counts and author (similar to FeedPage)
        const enriched = await Promise.all((data || []).map(async (post) => {
          const { count: comments } = await supabase.from('post_comments').select('*', { count: 'exact', head: true }).eq('post_id', post.id);
          const { data: votes } = await supabase.from('post_votes').select('vote_type').eq('post_id', post.id);
          const { data: profile } = await supabase.from('users').select('display_name, profile_picture_url').eq('user_id', post.user_id).maybeSingle();
          
          const up = votes?.filter(v => v.vote_type === 'up').length || 0;
          const down = votes?.filter(v => v.vote_type === 'down').length || 0;
          return { ...post, author: profile, upvotes: up, downvotes: down, comment_count: comments || 0 };
        }));
        
        setUserPosts(enriched);
      } catch (err) {
        console.error('Error fetching user posts:', err);
      }
    };

    const fetchUpvotedPosts = async () => {
      if (!user) return;
      try {
        // Get post IDs the user upvoted
        const { data: voteData, error: voteError } = await supabase
          .from('post_votes')
          .select('post_id')
          .eq('client_id', user.id)
          .eq('vote_type', 'up');

        if (voteError) throw voteError;
        
        const postIds = voteData?.map(v => v.post_id) || [];
        if (postIds.length === 0) {
          setUpvotedPosts([]);
          return;
        }

        const { data, error } = await supabase
          .from('feed_posts')
          .select('*')
          .in('id', postIds)
          .order('created_at', { ascending: false });

        if (error) throw error;

        const enriched = await Promise.all((data || []).map(async (post) => {
          const { count: comments } = await supabase.from('post_comments').select('*', { count: 'exact', head: true }).eq('post_id', post.id);
          const { data: votes } = await supabase.from('post_votes').select('vote_type').eq('post_id', post.id);
          const { data: profile } = await supabase.from('users').select('display_name, profile_picture_url').eq('user_id', post.user_id).maybeSingle();
          
          const up = votes?.filter(v => v.vote_type === 'up').length || 0;
          const down = votes?.filter(v => v.vote_type === 'down').length || 0;
          return { ...post, author: profile, upvotes: up, downvotes: down, comment_count: comments || 0 };
        }));

        setUpvotedPosts(enriched);
      } catch (err) {
        console.error('Error fetching upvoted posts:', err);
      }
    };

    if (activeTab === 'posts') fetchUserPosts();
    if (activeTab === 'votes') fetchUpvotedPosts();
  }, [user, activeTab]);


  const handlePreferenceChange = (key, value) => {
    const updatedPreferences = { ...preferences, [key]: value };
    setPreferences(updatedPreferences);
    localStorage.setItem("userPreferences", JSON.stringify(updatedPreferences));
  };

  const handleUsernameEdit = () => {
    if (!user) {
      setShowSignInModal(true);
      return;
    }
    if (isAnonymous) {
      alert("Please disable Anonymous Mode to edit your username.");
      return;
    }
    setTempUsername(username);
    setIsEditingUsername(true);
  };

  const handleToggleAnonymous = async () => {
    if (!user) {
      setShowSignInModal(true);
      return;
    }

    const newAnonState = !isAnonymous;

    // Update DB - only the is_anonymous flag
    const result = await updateUserProfile(user.id, { 
      is_anonymous: newAnonState,
      email: user.email // Ensure email is synced
    });

    if (!result.success) {
      setProfileError(`Error updating anonymous state: ${result.error}`);
      alert(`Error updating anonymous state: ${result.error}`);
      return;
    }

    setIsAnonymous(newAnonState);
    localStorage.setItem("isAnonymous", newAnonState.toString());
    localStorage.setItem("userUuid", user.id);
  };

  const handleUsernameSave = async () => {
    setUsernameError("");
    if (tempUsername.trim()) {
      const newUsername = tempUsername.trim();
      
      if (user) {
        setLoading(true);
        // Check uniqueness in DB
        const isUnique = await isUsernameUnique(newUsername, user.id);
        if (!isUnique) {
          setUsernameError("This username is already taken. Please choose another one.");
          setLoading(false);
          return;
        }
        
        // Save to DB
        const result = await updateUserProfile(user.id, { display_name: newUsername });
        if (!result.success) {
          setUsernameError(`Error saving username: ${result.error}`);
          setLoading(false);
          return;
        }
        setLoading(false);
      }
      
      setUsername(newUsername);
      localStorage.setItem("username", newUsername);
      if (user) localStorage.setItem("userUuid", user.id);
    }
    setIsEditingUsername(false);
  };

  const handleUsernameCancel = () => {
    setTempUsername("");
    setIsEditingUsername(false);
  };

  const handleProfilePictureChange = async (picture) => {
    setProfilePicture(picture);
    localStorage.setItem("profilePicture", picture);
    window.dispatchEvent(
      new CustomEvent("profile-avatar-updated", { detail: { avatarIndex: picture } })
    );
    
    if (user) {
      // Save index as string in profile_picture_url for now
      await updateUserProfile(user.id, { profile_picture_url: picture.toString() });
    }
    
    setShowAvatarModal(false);
  };

  // Handle sign out
  const handleSignOut = async () => {
    const result = await signOut();
    if (result.success) {
      setUser(null);
      alert(result.message);
    } else {
      alert(`Error signing out: ${result.error}`);
    }
  };

  // Handle modal close
  const handleCloseModal = () => {
    setShowSignInModal(false);
    setProfileError("");
  };

  const handleOpenSupportModal = () => {
    setSupportStatus({ type: "", message: "" });
    setShowSupportModal(true);
  };

  const handleSubmitSupport = async () => {
    const details = supportDetails.trim();
    const subject = supportSubject.trim();
    if (!details) {
      setSupportStatus({ type: "error", message: "Please add a short description before submitting." });
      return;
    }

    setIsSubmittingSupport(true);
    setSupportStatus({ type: "", message: "" });
    try {
      const clientId = getAppClientIdSync();
      const payload = {
        ticket_type: supportType,
        subject: subject || null,
        description: details,
        user_id: user?.id || null,
        client_id: clientId || null,
        email: user?.email || email || null,
        page_path: window.location.pathname,
        user_agent: navigator.userAgent || null,
        status: "open",
      };

      const { error } = await supabase.from("support_tickets").insert([payload]);
      if (error) {
        if ((error.message || "").toLowerCase().includes("relation") && (error.message || "").toLowerCase().includes("does not exist")) {
          throw new Error("Support form is not configured yet. Please create the support_tickets table first.");
        }
        throw new Error(error.message || "Could not submit your message.");
      }

      setSupportStatus({ type: "success", message: "Message sent. Thanks for the report." });
      setSupportSubject("");
      setSupportDetails("");
      setSupportType("bug");
    } catch (err) {
      setSupportStatus({ type: "error", message: err.message || "Failed to submit. Please try again." });
    } finally {
      setIsSubmittingSupport(false);
    }
  };

  const sectionStyle = {
    marginBottom: "30px",
    backgroundColor: "var(--bg-secondary)",
    padding: "20px",
    borderRadius: "8px",
    border: "1px solid var(--border-color)",
  };

  const sectionTitleStyle = {
    fontSize: "18px",
    fontWeight: "600",
    color: "var(--text-primary)",
    marginBottom: "15px",
  };

  const settingItemStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "15px",
    paddingBottom: "15px",
    borderBottom: "1px solid var(--border-color)",
  };

  const settingItemStyle_last = {
    ...settingItemStyle,
    borderBottom: "none",
    marginBottom: "0",
    paddingBottom: "0",
  };

  const labelStyle = {
    fontSize: "16px",
    color: "var(--text-primary)",
    fontWeight: "500",
  };

  const toggleSwitchStyle = {
    position: "relative",
    width: "50px",
    height: "28px",
    backgroundColor: preferences.notifications ? "#0c2340" : "#ccc",
    borderRadius: "14px",
    cursor: "pointer",
    border: "none",
    transition: "background-color 0.3s ease",
  };

  const selectStyle = {
    padding: "8px 12px",
    borderRadius: "6px",
    border: "1px solid #ccc",
    fontSize: "14px",
    cursor: "pointer",
  };

  const infoBoxStyle = {
    backgroundColor: theme === 'dark' ? "rgba(59,130,246,0.14)" : "rgba(12,35,64,0.06)",
    border: "1px solid " + (theme === 'dark' ? "rgba(148,163,184,0.35)" : "rgba(12,35,64,0.18)"),
    borderRadius: "6px",
    padding: "15px",
    fontSize: "14px",
    color: theme === 'dark' ? "#dbeafe" : "#0c2340",
    marginBottom: "20px",
  };

  const buttonStyle = {
    padding: "10px 20px",
    backgroundColor: "#0c2340",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
    marginRight: "10px",
    marginTop: "10px",
  };

  const linkButtonStyle = {
    padding: "10px 14px",
    backgroundColor: theme === "dark" ? "rgba(255,255,255,0.08)" : "transparent",
    color: theme === "dark" ? "#ffffff" : "var(--text-secondary)",
    border: theme === "dark" ? "1px solid rgba(255,255,255,0.24)" : "1px solid var(--border-color)",
    boxShadow: theme === "dark" ? "0 1px 3px rgba(0,0,0,0.25)" : "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: "600",
    minHeight: "42px",
    width: "100%",
    minWidth: "0",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    transition: "all 0.2s ease",
  };

  const modalOverlayStyle = {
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
  };

  const modalContentStyle = {
    backgroundColor: "var(--bg-secondary)",
    borderRadius: "12px",
    padding: "30px",
    maxWidth: "600px",
    width: "90%",
    maxHeight: "75vh",
    overflowY: "auto",
    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
  };

  const modalTitleStyle = {
    fontSize: "24px",
    fontWeight: "bold",
    color: "var(--text-primary)",
    marginBottom: "15px",
  };

  const modalSectionStyle = {
    marginBottom: "20px",
    fontSize: "14px",
    lineHeight: "1.6",
    color: "var(--text-secondary)",
  };

  const modalSectionTitleStyle = {
    fontSize: "16px",
    fontWeight: "600",
    color: "var(--text-primary)",
    marginTop: "15px",
    marginBottom: "8px",
  };

  const closeButtonStyle = {
    padding: "10px 14px",
    backgroundColor: "#0c2340",
    color: "#ffffff",
    border: "1px solid #0c2340",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
    minHeight: "42px",
    width: "100%",
    minWidth: "0",
    marginTop: "0",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
  };

  const settingsModalStyle = {
    ...modalContentStyle,
    maxWidth: "600px",
    border: "1px solid var(--border-color)",
    padding: "22px",
  };

  const settingsHeaderStyle = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "14px",
  };

  const settingsCloseIconStyle = {
    width: "36px",
    height: "36px",
    borderRadius: "10px",
    border: "1px solid var(--border-color)",
    backgroundColor: "var(--bg-primary)",
    color: "var(--text-secondary)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    padding: 0,
  };

  const settingsSectionStyle = {
    ...sectionStyle,
    marginBottom: "24px",
    backgroundColor: "var(--bg-primary)",
    padding: "18px",
    borderRadius: "10px",
    border: "1px solid var(--border-color)",
  };

  const settingsFooterStyle = {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    marginTop: "8px",
  };

  const settingsLegalButtonsStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "10px",
  };

  const settingsCloseRowStyle = {
    width: "calc((100% - 20px) / 3)",
    marginLeft: "auto",
  };

  const dangerOutlineButtonStyle = {
    ...buttonStyle,
    marginTop: "15px",
    backgroundColor: "#ef4444",
    color: "#ffffff",
    border: "1px solid #ef4444",
    boxShadow: "0 4px 12px rgba(239, 68, 68, 0.3)",
  };

  const neutralOutlineButtonStyle = {
    ...buttonStyle,
    marginTop: "0",
    marginRight: "0",
    padding: "10px 14px",
    backgroundColor: "transparent",
    color: "var(--text-primary)",
    border: "1px solid var(--border-color)",
  };

  const guestAccountStackStyle = {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
    marginTop: "6px",
  };

  const guestSignInButtonStyle = {
    ...buttonStyle,
    marginTop: "0",
    marginRight: "0",
    alignSelf: "flex-start",
    padding: "11px 16px",
    borderRadius: "8px",
  };

  const guestInfoBoxStyle = {
    ...infoBoxStyle,
    marginBottom: "0",
    maxWidth: "460px",
    lineHeight: "1.45",
  };

  const avatarGridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(60px, 1fr))",
    gap: "12px",
    marginTop: "15px",
  };

  const avatarOptionStyle = (isSelected) => ({
    width: "60px",
    height: "60px",
    borderRadius: "50%",
    backgroundColor: "var(--bg-primary)",
    border: isSelected ? "3px solid #0c2340" : "2px solid var(--border-color)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "28px",
    cursor: "pointer",
    transition: "all 0.2s ease",
    padding: 0,
    overflow: "hidden",
  });

  const inputStyle = {
    padding: "8px 12px",
    borderRadius: "6px",
    border: "1px solid var(--border-color)",
    fontSize: "16px",
    backgroundColor: "var(--bg-primary)",
    color: "var(--text-primary)",
  };

  // Available avatar options
  const avatarOptions = [
    "/profile-icons/avatar-0.png",
    "/profile-icons/avatar-1.png",
    "/profile-icons/avatar-2.png",
    "/profile-icons/avatar-3.png",
    "/profile-icons/avatar-4.png",
    "/profile-icons/avatar-5.png",
    "/profile-icons/avatar-6.png",
  ];

  return (
    <div className="profile-page">
      <div className="profile-page__header">
        <h1 className="profile-page__title">Profile</h1>
        <button
          type="button"
          className="profile-page__settings-btn"
          onClick={() => setShowSettingsModal(true)}
          aria-label="Settings"
          title="Settings"
        >
          <Settings size={22} strokeWidth={2} />
        </button>
      </div>

      <div className="profile-page__hero">
        <div
          className={`profile-page__avatar-wrap${isAnonymous ? " profile-page__avatar-wrap--disabled" : ""}`}
          onClick={() => !isAnonymous && setShowAvatarModal(true)}
          title={isAnonymous ? "Avatar changes are disabled in Anonymous Mode" : "Click to change avatar"}
          role={isAnonymous ? undefined : "button"}
          tabIndex={isAnonymous ? -1 : 0}
          onKeyDown={(e) => {
            if (!isAnonymous && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setShowAvatarModal(true);
            }
          }}
        >
          {isAnonymous ? (
            <div className="profile-page__avatar profile-page__avatar--anonymous" aria-hidden>
              <UserRound size={44} strokeWidth={1.75} />
            </div>
          ) : (
            <img
              src={avatarOptions[profilePicture] || avatarOptions[0]}
              alt="Profile avatar"
              className="profile-page__avatar"
            />
          )}
        </div>

        <div className="profile-page__meta">
          {!isEditingUsername ? (
            <>
              <div className="profile-page__name-row">
                <span className="profile-page__display-name">
                  {isAnonymous ? "Anonymous User" : (username || "Anonymous Student")}
                </span>
                {!isAnonymous && (
                  <button
                    type="button"
                    className="profile-page__btn-edit"
                    onClick={handleUsernameEdit}
                  >
                    Edit
                  </button>
                )}
              </div>

              <div className="profile-page__toggle-row">
                <div
                  className={`profile-page__toggle${isAnonymous ? " profile-page__toggle--on" : ""}`}
                  onClick={handleToggleAnonymous}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleToggleAnonymous();
                    }
                  }}
                  role="switch"
                  aria-checked={isAnonymous}
                  tabIndex={0}
                >
                  <div className="profile-page__toggle-knob" />
                </div>
                <span className="profile-page__toggle-label">
                  Anonymous Mode {isAnonymous ? "Enabled" : "Disabled"}
                </span>
              </div>

              <p className="profile-page__hint">
                This is how you&apos;ll appear to other users
              </p>
            </>
          ) : (
            <>
              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ position: "relative" }}>
                  <input
                    type="text"
                    value={tempUsername}
                    onChange={(e) => {
                      setTempUsername(e.target.value);
                      setUsernameError("");
                    }}
                    className={`profile-page__username-input${usernameError ? " profile-page__username-input--error" : ""}`}
                    placeholder="Enter username"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleUsernameSave();
                      if (e.key === "Escape") handleUsernameCancel();
                    }}
                  />
                  {usernameError && (
                    <div style={{
                      color: "#dc2626",
                      fontSize: "12px",
                      marginTop: "4px",
                      fontWeight: "500",
                      position: "absolute",
                      left: "4px",
                      top: "100%"
                    }}>
                      {usernameError}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", gap: "8px", marginTop: usernameError ? "25px" : "0" }}>
                  <button
                    type="button"
                    className="profile-page__btn-save"
                    onClick={handleUsernameSave}
                    disabled={loading}
                  >
                    {loading ? "..." : "Save"}
                  </button>
                  <button
                    type="button"
                    className="profile-page__btn-cancel"
                    onClick={handleUsernameCancel}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              </div>
              <p className="profile-page__hint">
                Choose a username that represents you
              </p>
            </>
          )}
        </div>
      </div>

      <div className="profile-page__tabs-container" style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        {canScrollLeft && (
          <button 
            type="button"
            className="profile-page__tab-arrow profile-page__tab-arrow--left" 
            onClick={() => tabsRef.current.scrollBy({ left: -150, behavior: 'smooth' })}
            aria-label="Scroll left"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>
        )}
        
        <div className="profile-page__tabs" role="tablist" ref={tabsRef} onScroll={checkTabScroll}>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "favorites"}
          className={`profile-page__tab${activeTab === "favorites" ? " profile-page__tab--active" : ""}`}
          onClick={() => setActiveTab("favorites")}
        >
          Favorites
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "posts"}
          className={`profile-page__tab${activeTab === "posts" ? " profile-page__tab--active" : ""}`}
          onClick={() => setActiveTab("posts")}
        >
          My Posts
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "votes"}
          className={`profile-page__tab${activeTab === "votes" ? " profile-page__tab--active" : ""}`}
          onClick={() => setActiveTab("votes")}
        >
          My Votes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "notifications"}
          className={`profile-page__tab${activeTab === "notifications" ? " profile-page__tab--active" : ""}`}
          onClick={() => setActiveTab("notifications")}
        >
          Notifications
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "calendar"}
          className={`profile-page__tab${activeTab === "calendar" ? " profile-page__tab--active" : ""}`}
          onClick={() => setActiveTab("calendar")}
        >
          Calendar
        </button>
        </div>

        {canScrollRight && (
          <button 
            type="button"
            className="profile-page__tab-arrow profile-page__tab-arrow--right" 
            onClick={() => tabsRef.current.scrollBy({ left: 150, behavior: 'smooth' })}
            aria-label="Scroll right"
          >
            <ChevronRight size={20} strokeWidth={2.5} />
          </button>
        )}
      </div>

      <div className="profile-page__content">
        <div style={{ padding: 0 }}>
          {activeTab === "favorites" && (
            <div className="profile-page__stack">
              <div className="profile-page__section">
                <div className="profile-page__section-head">
                  <h2 className="profile-page__section-title">My Favorite Spots</h2>
                  <div className="view-toggle-container">
                    <button
                      className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                      onClick={() => handleViewModeChange('list')}
                      aria-label="List view"
                      title="List View"
                    >
                      <List size={18} />
                    </button>
                    <button
                      className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                      onClick={() => handleViewModeChange('grid')}
                      aria-label="Large grid view"
                      title="Large Grid"
                    >
                      <LayoutGrid size={18} />
                    </button>
                    <button
                      className={`view-toggle-btn ${viewMode === 'grid-small' ? 'active' : ''}`}
                      onClick={() => handleViewModeChange('grid-small')}
                      aria-label="Small grid view"
                      title="Small Grid"
                    >
                      <Grid3X3 size={18} />
                    </button>
                  </div>
                </div>
                <p className="profile-page__section-lead">
                  You&apos;ll get notifications when others post about these locations.
                </p>

                {!user ? (
                  <p className="profile-page__empty">Sign in to favorite spots.</p>
                ) : favLoading ? (
                  <p className="profile-page__hint" style={{ fontStyle: "normal" }}>Loading favorites...</p>
                ) : favorites.length === 0 ? (
                  <p className="profile-page__empty">
                    No favorites yet. Start favoriting spots to get updates!
                  </p>
                ) : (
                  <div className={`spots-grid view-${viewMode}`} style={{ marginTop: "20px" }}>
                    {favorites.map(favId => {
                      const spot = studySpots.find(s => s.id === favId);
                      if (!spot) return null;
                      return (
                        <div key={favId} className="spot-card-wrapper">
                          <SpotCard
                            spot={spot}
                            onClick={() => navigate(`/spots/${spot.id}`)}
                            showLiveStatus={true}
                            verboseStatus={viewMode === 'list'}
                            style={{ height: '100%' }}
                            disableSharedLayout={true}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "posts" && (
            <div className="profile-page__stack profile-page__stack--tight">
              {userPosts.length > 0 ? (
                userPosts.map(post => (
                  <FeedCard key={post.id} post={post} />
                ))
              ) : (
                <div className="profile-page__empty profile-page__empty--center">
                  <p>You haven&apos;t posted anything yet.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === "votes" && (
            <div className="profile-page__stack profile-page__stack--tight">
              {upvotedPosts.length > 0 ? (
                upvotedPosts.map(post => (
                  <FeedCard key={post.id} post={post} />
                ))
              ) : (
                <div className="profile-page__empty profile-page__empty--center">
                  <p>You haven&apos;t upvoted any posts yet.</p>
                </div>
              )}
            </div>
          )}

        </div>
        {activeTab === "notifications" && (
          <div className="profile-page__section">
            <h2 className="profile-page__section-title">Notifications</h2>
            {user ? (
              <NotificationList />
            ) : (
              <p className="profile-page__empty">Sign in to view your notifications.</p>
            )}
          </div>
        )}

        {activeTab === "calendar" && (
          <div className="profile-page__section">
            <CalendarTab />
          </div>
        )}
      </div>

      {/* Settings Modal */}
      {showSettingsModal && (
        <div style={modalOverlayStyle} onClick={() => setShowSettingsModal(false)}>
          <div
            style={settingsModalStyle}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={settingsHeaderStyle}>
              <h2 style={{ ...modalTitleStyle, margin: 0 }}>Settings</h2>
              <button
                type="button"
                style={settingsCloseIconStyle}
                onClick={() => setShowSettingsModal(false)}
                aria-label="Close settings"
              >
                <X size={18} />
              </button>
            </div>

            {/* Account Section */}
            <div style={settingsSectionStyle}>
              <h3 style={sectionTitleStyle}>Account</h3>
              {user ? (
                <>
                  <div style={infoBoxStyle}>
                    <strong>Signed In As:</strong>
                    <br />
                    <span style={{ fontSize: "14px", color: "var(--text-primary)" }}>
                      {user.email}
                    </span>
                  </div>
                  <button
                    style={dangerOutlineButtonStyle}
                    onClick={handleSignOut}
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <div style={guestAccountStackStyle}>
                    <button
                      style={guestSignInButtonStyle}
                      onClick={() => setShowSignInModal(true)}
                    >
                      Sign In / Create Account
                    </button>
                    <div style={guestInfoBoxStyle}>
                      You are currently using StudySphere as a guest.
                      Sign in to save your profile, preferences, and activity across devices.
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Preferences Section */}
            <div style={{ ...settingsSectionStyle, marginBottom: "18px" }}>
              <h2 style={sectionTitleStyle}>Preferences</h2>
              <div style={settingItemStyle}>
                <label style={labelStyle}>Theme</label>
                <select
                  value={theme}
                  onChange={(e) => {
                    toggleTheme(e.target.value);
                    handlePreferenceChange("theme", e.target.value);
                  }}
                  style={{ ...selectStyle, backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }}
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
              <div style={settingItemStyle_last}>
                <label style={labelStyle}>Notifications</label>
                <button
                  style={toggleSwitchStyle}
                  onClick={() =>
                    handlePreferenceChange("notifications", !preferences.notifications)
                  }
                >
                  <div
                    style={{
                      position: "absolute",
                      top: "2px",
                      left: preferences.notifications ? "24px" : "2px",
                      width: "24px",
                      height: "24px",
                      backgroundColor: "white",
                      borderRadius: "12px",
                      transition: "left 0.3s ease",
                    }}
                  />
                </button>
              </div>
            </div>

            <div style={settingsFooterStyle}>
              {/* Help & Legal Buttons */}
              <div style={settingsLegalButtonsStyle}>
                <button
                  style={linkButtonStyle}
                  onClick={handleOpenSupportModal}
                >
                  Report Bug / Contact
                </button>
                <button
                  style={linkButtonStyle}
                  onClick={() => setShowPrivacy(true)}
                >
                  Privacy Policy
                </button>
                <button
                  style={linkButtonStyle}
                  onClick={() => setShowTerms(true)}
                >
                  Terms of Service
                </button>
              </div>

              <div style={settingsCloseRowStyle}>
                <button
                  style={closeButtonStyle}
                  onClick={() => setShowSettingsModal(false)}
                >
                  Close Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Support Modal */}
      {showSupportModal && (
        <div style={modalOverlayStyle} onClick={() => setShowSupportModal(false)}>
          <div
            style={{
              ...modalContentStyle,
              maxWidth: "520px",
              border: "1px solid var(--border-color)",
              padding: "22px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ ...modalTitleStyle, marginBottom: "8px" }}>Report a Bug / Contact Us</h2>
            <p style={{ margin: "0 0 16px 0", fontSize: "14px", color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Share bugs, questions, or feedback. We use this to improve StudySphere.
            </p>

            {supportStatus.message && (
              <div
                style={{
                  marginBottom: "14px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  fontSize: "14px",
                  lineHeight: 1.45,
                  backgroundColor: supportStatus.type === "success" ? "rgba(12,35,64,0.08)" : "rgba(185,28,28,0.08)",
                  border: supportStatus.type === "success" ? "1px solid rgba(12,35,64,0.2)" : "1px solid rgba(185,28,28,0.22)",
                  color: supportStatus.type === "success" ? "#0c2340" : "#b91c1c",
                }}
              >
                {supportStatus.message}
              </div>
            )}

            <div style={{ marginBottom: "12px" }}>
              <label style={{ ...modalSectionTitleStyle, fontSize: "14px", margin: "0 0 6px 0" }}>Type</label>
              <select
                value={supportType}
                onChange={(e) => setSupportType(e.target.value)}
                disabled={isSubmittingSupport}
                style={{ ...selectStyle, width: "100%", backgroundColor: "var(--bg-primary)", color: "var(--text-primary)", borderColor: "var(--border-color)" }}
              >
                <option value="bug">Bug Report</option>
                <option value="contact">Contact / Question</option>
                <option value="feedback">Product Feedback</option>
              </select>
            </div>

            <div style={{ marginBottom: "12px" }}>
              <label style={{ ...modalSectionTitleStyle, fontSize: "14px", margin: "0 0 6px 0" }}>Subject (optional)</label>
              <input
                type="text"
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                disabled={isSubmittingSupport}
                placeholder="Short summary"
                style={{ ...inputStyle, width: "100%", boxSizing: "border-box" }}
              />
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ ...modalSectionTitleStyle, fontSize: "14px", margin: "0 0 6px 0" }}>Details *</label>
              <textarea
                value={supportDetails}
                onChange={(e) => setSupportDetails(e.target.value)}
                disabled={isSubmittingSupport}
                placeholder="Tell us what happened, where you saw it, and what you expected."
                style={{
                  ...inputStyle,
                  width: "100%",
                  boxSizing: "border-box",
                  minHeight: "110px",
                  resize: "vertical",
                  fontFamily: "inherit",
                }}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              {supportStatus.type === "success" ? (
                <button
                  style={{
                    ...closeButtonStyle,
                    minWidth: "170px",
                  }}
                  onClick={() => setShowSupportModal(false)}
                >
                  Close
                </button>
              ) : (
                <>
                  <button
                    style={{ ...neutralOutlineButtonStyle, minWidth: "130px", minHeight: "42px" }}
                    onClick={() => setShowSupportModal(false)}
                    disabled={isSubmittingSupport}
                  >
                    Cancel
                  </button>
                  <button
                    style={{
                      ...closeButtonStyle,
                      minWidth: "170px",
                      opacity: isSubmittingSupport ? 0.85 : 1,
                      cursor: isSubmittingSupport ? "not-allowed" : "pointer",
                    }}
                    onClick={handleSubmitSupport}
                    disabled={isSubmittingSupport}
                  >
                    {isSubmittingSupport ? "Sending..." : "Send Message"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Avatar Selection Modal */}
      {showAvatarModal && (
        <div style={modalOverlayStyle} onClick={() => setShowAvatarModal(false)}>
          <div
            style={{
              ...modalContentStyle,
              maxWidth: "500px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={modalTitleStyle}>Choose Your Avatar</h2>
            <div style={avatarGridStyle}>
              {avatarOptions.map((avatar, index) => (
                <div
                  key={index}
                  style={avatarOptionStyle(profilePicture === index)}
                  onClick={() => handleProfilePictureChange(index)}
                >
                  <img
                    src={avatar}
                    alt={`Avatar ${index}`}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </div>
              ))}
            </div>
            <button
              style={closeButtonStyle}
              onClick={() => setShowAvatarModal(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      {showPrivacy && (
        <div style={modalOverlayStyle} onClick={() => setShowPrivacy(false)}>
          <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
            <h2 style={modalTitleStyle}>Privacy Policy</h2>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>1. Introduction</h3>
              <p>
                StudySphere ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our application.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>2. Information We Collect</h3>
              <p>
                <strong>Anonymous Identifiers:</strong> We generate a unique, anonymous client ID stored locally on your device to track your activity without requiring personal information or login credentials.
              </p>
              <p>
                <strong>User-Generated Content:</strong> Posts, comments, and other content you choose to share are stored on our servers.
              </p>
              <p>
                <strong>Device Information:</strong> Basic device/browser information for functionality (not for tracking or advertising).
              </p>
              <p>
                <strong>Location Data (if permitted):</strong> Used only to support map features, nearby spot context, and check-in validation.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>3. How We Use Your Information</h3>
              <p>
                • To provide and maintain the StudySphere application
              </p>
              <p>
                • To process and display your posts and comments
              </p>
              <p>
                • To improve user experience and app functionality
              </p>
              <p>
                • To prevent abuse and enforce community guidelines
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>4. Data Security</h3>
              <p>
                We use industry-standard security measures to protect your data. Your anonymous identifier is stored locally on your device and transmitted securely to our servers via encrypted connections (HTTPS).
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>5. Data Retention</h3>
              <p>
                Your anonymous ID is retained locally until you clear your browser cache. User-generated content is retained to maintain community integrity but may be deleted if it violates our Terms of Service.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>6. Third-Party Services</h3>
              <p>
                StudySphere uses Supabase for data storage and authentication infrastructure. Your data is subject to Supabase's privacy policies. We do not share your data with third parties for marketing purposes.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>7. User Rights</h3>
              <p>
                You have the right to request information about the data we hold on you and to request deletion of your data, subject to legal obligations.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>8. Changes to This Policy</h3>
              <p>
                We may update this Privacy Policy periodically. Continued use of StudySphere constitutes acceptance of any changes.
              </p>
            </div>

            <button
              style={closeButtonStyle}
              onClick={() => setShowPrivacy(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Terms of Service Modal */}
      {showTerms && (
        <div style={modalOverlayStyle} onClick={() => setShowTerms(false)}>
          <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
            <h2 style={modalTitleStyle}>Terms of Service</h2>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>1. Acceptance of Terms</h3>
              <p>
                By accessing and using StudySphere, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>2. License and Site Access</h3>
              <p>
                StudySphere grants you a limited, non-exclusive, non-transferable license to use the application for personal, non-commercial use only. You may not reproduce, distribute, or transmit content without permission.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>3. User Conduct</h3>
              <p>
                You agree NOT to:
              </p>
              <p>
                • Post or transmit hateful, threatening, harassing, abusive, or defamatory content
              </p>
              <p>
                • Engage in spam, flooding, or disruptive behavior
              </p>
              <p>
                • Impersonate others or misrepresent your identity
              </p>
              <p>
                • Post sexually explicit or obscene content
              </p>
              <p>
                • Share personal information of others without consent
              </p>
              <p>
                • Attempt to breach security or access unauthorized areas
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>4. Content Moderation</h3>
              <p>
                StudySphere reserves the right to remove any content that violates these Terms of Service or our community guidelines. We may suspend or terminate accounts that repeatedly violate our policies without notice.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>5. Profanity and Harmful Content</h3>
              <p>
                Automated systems scan posts for inappropriate language and harmful content. Posts containing violations may be flagged, filtered, or removed at our discretion.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>6. Liability Disclaimer</h3>
              <p>
                STUDYSPHERE IS PROVIDED "AS IS" WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED. WE DISCLAIM ALL WARRANTIES INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
              </p>
              <p>
                IN NO EVENT SHALL STUDYSPHERE BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING FROM YOUR USE OF OR INABILITY TO USE THE SERVICE.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>7. Limitation of Liability</h3>
              <p>
                Our total liability for any claim arising from this agreement shall not exceed the amount you paid for using StudySphere (if applicable). Some jurisdictions do not allow limitation of liability, so this may not apply to you.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>8. Indemnification</h3>
              <p>
                You agree to indemnify and hold harmless StudySphere, its developers, and affiliated parties from any claims, damages, or losses arising from your use of the service or violation of these Terms.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>9. Intellectual Property</h3>
              <p>
                All content, features, and functionality of StudySphere are owned by StudySphere, its licensors, or other providers of such material. Your user-generated content remains your property, but you grant StudySphere a license to display it on the platform.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>10. Termination</h3>
              <p>
                StudySphere may terminate or suspend your access to the service at any time, with or without cause, with or without notice, for any reason including violation of these Terms.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>11. Governing Law</h3>
              <p>
                This agreement and your use of StudySphere are governed by applicable local, state, and federal laws. Any disputes shall be resolved in accordance with applicable jurisdiction.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>12. Changes to Terms</h3>
              <p>
                StudySphere reserves the right to modify these Terms at any time. Continued use of the service constitutes acceptance of modified terms. We will notify users of significant changes where possible.
              </p>
            </div>

            <div style={modalSectionStyle}>
              <h3 style={modalSectionTitleStyle}>13. Contact Information</h3>
              <p>
                If you have questions about these Terms of Service, please contact us through the "Contact Support" option in the app.
              </p>
            </div>

            <button
              style={closeButtonStyle}
              onClick={() => setShowTerms(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Sign In Modal */}
      <SignInModal
        isOpen={showSignInModal}
        onClose={handleCloseModal}
        onSuccess={(newUser) => {
          setUser(newUser);
          setShowSignInModal(false);
        }}
      />
    </div>
  );
}
