// src/pages/ProfilePage.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useTheme } from "../ThemeContext";
import { signIn, signUp, signOut, getCurrentUser, onAuthStateChange, getAppClientIdSync } from "../services/authService";
import { useFavorites } from "../features/spots/hooks/useFavorites";
import { useSpots } from "../features/spots/context/SpotsContext";
import NotificationList from "../features/profile/components/NotificationList";
import SpotCard from "../features/spots/components/SpotCard";
import CalendarTab from "../features/profile/components/CalendarTab";
import AuthRequiredModal from "../components/AuthRequiredModal";
import FeedCard from "../features/feed/components/FeedCard";
import { getUserProfile, updateUserProfile, isUsernameUnique } from "../services/userService";
import "../features/spots/Spots.css";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [preferences, setPreferences] = useState({
    theme: "light",
    notifications: true,
  });
  const [clientId, setClientId] = useState("");
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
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
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [usernameError, setUsernameError] = useState("");
  const [userPosts, setUserPosts] = useState([]);
  const [upvotedPosts, setUpvotedPosts] = useState([]);
  const [activeTab, setActiveTab] = useState("favorites"); // feeds favorites, posts, votes
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('profileFavoritesViewMode') || 'list';
  });

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    localStorage.setItem('profileFavoritesViewMode', mode);
  };

  useEffect(() => {
    // Get the anonymous client ID
    const id = getAppClientIdSync();
    if (id) {
      setClientId(id);
    }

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

    // Check for existing user on mount
    const checkUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      if (currentUser) {
        // Load profile from database
        const profile = await getUserProfile(currentUser.id);
        if (profile) {
          if (profile.display_name) {
            setUsername(profile.display_name);
            setIsAnonymous(profile.display_name === "Anonymous User");
            // Store the association for future device-sharing checks
            localStorage.setItem("userUuid", currentUser.id);
            localStorage.setItem("username", profile.display_name);
          } else {
            // DB has no name, check localStorage but VERIFY UUID
            const savedUuid = localStorage.getItem("userUuid");
            const savedUsername = localStorage.getItem("username");
            
            if (savedUuid === currentUser.id && savedUsername && savedUsername !== "Anonymous User") {
              // Valid local name for this specific user
              setUsername(savedUsername);
              setIsAnonymous(false);
              // Sync this to DB immediately
              await updateUserProfile(currentUser.id, { display_name: savedUsername });
            } else {
              // Mismatch or first time, stay anonymous
              setUsername("Anonymous User");
              setIsAnonymous(true);
            }
          }
          
          // Ensure email is synced
          if (profile.email) {
            setEmail(profile.email);
          } else if (currentUser.email) {
            await updateUserProfile(currentUser.id, { email: currentUser.email });
            setEmail(currentUser.email);
          }
        } else if (currentUser.email) {
          // No profile at all, create one
          await updateUserProfile(currentUser.id, { 
            email: currentUser.email,
            display_name: "Anonymous User"
          });
          setEmail(currentUser.email);
          setUsername("Anonymous User");
          setIsAnonymous(true);
        }
      } else {
        // Local storage fallback for anonymous
        const savedUsername = localStorage.getItem("username");
        if (savedUsername) {
          setUsername(savedUsername);
          setIsAnonymous(savedUsername === "Anonymous User");
        }
      }
    };
    checkUser();

    // Listen to Auth State Changes
    const subscription = onAuthStateChange(async (event, session) => {
      const newUser = session?.user ?? null;
      setUser(newUser);
      
      if (newUser) {
        const profile = await getUserProfile(newUser.id);
        if (profile) {
          if (profile.display_name) {
            setUsername(profile.display_name);
            setIsAnonymous(profile.display_name === "Anonymous User");
            localStorage.setItem("userUuid", newUser.id);
            localStorage.setItem("username", profile.display_name);
          }
          if (profile.profile_picture_url) setProfilePicture(parseInt(profile.profile_picture_url, 10) || 0);
          if (profile.email) setEmail(profile.email);
        }
      } else {
        // Clear sensitive local data on sign out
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

  const generateRandomUsername = async (userId) => {
    let uniqueName = "";
    let isUnique = false;
    let attempts = 0;
    
    while (!isUnique && attempts < 10) {
      const randomId = Math.floor(1000 + Math.random() * 9000);
      uniqueName = `SphereUser_${randomId}`;
      isUnique = await isUsernameUnique(uniqueName, userId);
      attempts++;
    }
    
    return uniqueName || `SphereUser_${Date.now().toString().slice(-4)}`;
  };

  const handlePreferenceChange = (key, value) => {
    const updatedPreferences = { ...preferences, [key]: value };
    setPreferences(updatedPreferences);
    localStorage.setItem("userPreferences", JSON.stringify(updatedPreferences));
  };

  const handleUsernameEdit = () => {
    if (!user) {
      setShowAuthModal(true);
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
      setShowAuthModal(true);
      return;
    }

    const newAnonState = !isAnonymous;
    let newUsername = "";

    if (newAnonState) {
      // Enabling Anonymous
      localStorage.setItem("lastUsername", username);
      newUsername = "Anonymous User";
    } else {
      // Disabling Anonymous - restore last custom name
      const lastCustomName = localStorage.getItem("lastUsername");
      
      if (!lastCustomName || lastCustomName === "Anonymous User" || lastCustomName === "Anonymous Student") {
        // First time switching from anonymous to not, or no valid previous name
        newUsername = await generateRandomUsername(user.id);
      } else {
        newUsername = lastCustomName;
      }
      
      localStorage.setItem("lastUsername", newUsername);
    }

    // Update DB
    const result = await updateUserProfile(user.id, { 
      display_name: newUsername,
      email: user.email // Ensure email is synced as well
    });
    if (!result.success) {
      setError(`Error updating anonymous state: ${result.error}`);
      return;
    }

    setIsAnonymous(newAnonState);
    setUsername(newUsername);
    localStorage.setItem("username", newUsername);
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
    
    if (user) {
      // Save index as string in profile_picture_url for now
      await updateUserProfile(user.id, { profile_picture_url: picture.toString() });
    }
    
    setShowAvatarModal(false);
  };

  // Handle sign up
  const handleSignUp = async (e) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!email.trim()) {
      setError("Email is required");
      return;
    }
    if (!password.trim()) {
      setError("Password is required");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    const result = await signUp(email, password);
    setLoading(false);

    if (!result.success) {
      setError(result.error);
    } else {
      setError("");
      alert(result.message);
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setIsSigningUp(false);
    }
  };

  // Handle sign in
  const handleSignInSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Email is required");
      return;
    }
    if (!password.trim()) {
      setError("Password is required");
      return;
    }

    setLoading(true);
    const result = await signIn(email, password);
    setLoading(false);

    if (!result.success) {
      setError(result.error);
    } else {
      setError("");
      setUser(result.data.user);
      alert(result.message);
      setShowSignInModal(false);
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setIsSigningUp(false);
    }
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
    setError("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setIsSigningUp(false);
  };

  const containerStyle = {
    maxWidth: "800px",
    margin: "0 auto",
    padding: "20px",
    fontFamily: "Arial, sans-serif",
    position: "relative",
  };

  const headerContainerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  };

  const titleStyle = {
    fontSize: "28px",
    fontWeight: "bold",
    color: "var(--text-primary)",
    margin: 0,
  };

  const settingsIconStyle = {
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    backgroundColor: "var(--bg-secondary)",
    border: "2px solid var(--border-color)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    cursor: "pointer",
    fontSize: "20px",
    transition: "all 0.2s ease",
    color: "var(--text-primary)",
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
    backgroundColor: preferences.notifications ? "#007bff" : "#ccc",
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
    backgroundColor: theme === 'dark' ? "#1e3a5f" : "#e7f3ff",
    border: "1px solid " + (theme === 'dark' ? "#2d5a8a" : "#b3d9ff"),
    borderRadius: "6px",
    padding: "15px",
    fontSize: "14px",
    color: theme === 'dark' ? "#a8d8ff" : "#004085",
    marginBottom: "20px",
  };

  const buttonStyle = {
    padding: "10px 20px",
    backgroundColor: "#007bff",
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
    padding: "8px 12px",
    backgroundColor: "transparent",
    color: "#007bff",
    border: "1px solid #007bff",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: "600",
    marginRight: "8px",
    marginTop: "10px",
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
    padding: "10px 20px",
    backgroundColor: "#6c757d",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
    marginTop: "20px",
  };

  const profileHeaderStyle = {
    display: "flex",
    alignItems: "center",
    gap: "30px",
    marginBottom: "30px",
    padding: "30px",
    backgroundColor: "var(--bg-secondary)",
    borderRadius: "12px",
    border: "1px solid var(--border-color)",
  };

  const profileIconWrapperStyle = {
    position: "relative",
    cursor: "pointer",
    transition: "transform 0.2s ease",
  };

  const profileIconLargeStyle = {
    width: "120px",
    height: "120px",
    borderRadius: "50%",
    border: "3px solid var(--border-color)",
    objectFit: "cover",
    transition: "border-color 0.2s ease",
  };

  const usernameContainerStyle = {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  };

  const tabContainerStyle = {
    display: "flex",
    borderBottom: "2px solid var(--border-color)",
    marginBottom: "30px",
    gap: "5px",
    marginTop: "30px",
    overflowX: "auto",
    paddingBottom: "2px",
  };

  const tabStyle = (isActive) => ({
    padding: "12px 24px",
    backgroundColor: isActive ? "var(--bg-secondary)" : "transparent",
    color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
    border: "none",
    borderBottom: isActive ? "3px solid #007bff" : "3px solid transparent",
    cursor: "pointer",
    fontSize: "16px",
    fontWeight: isActive ? "600" : "500",
    transition: "all 0.2s ease",
    marginBottom: "-2px",
    whiteSpace: "nowrap",
  });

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
    border: isSelected ? "3px solid #007bff" : "2px solid var(--border-color)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "28px",
    cursor: "pointer",
    transition: "all 0.2s ease",
    padding: 0,
    overflow: "hidden",
  });

  const usernameTextStyle = {
    fontSize: "24px",
    fontWeight: "600",
    color: "var(--text-primary)",
  };

  const editButtonStyle = {
    padding: "6px 12px",
    backgroundColor: "#007bff",
    color: "white",
    border: "none",
    borderRadius: "4px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "600",
  };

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
    <div style={containerStyle}>
      {/* Header with Title and Settings Icon */}
      <div style={headerContainerStyle}>
        <h1 style={titleStyle}>Profile</h1>
        <img
          src="/SettingsButton.png"
          alt="Settings"
          style={{
            ...settingsIconStyle,
            objectFit: "contain",
          }}
          onClick={() => setShowSettingsModal(true)}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "var(--border-color)";
            e.currentTarget.style.transform = "scale(1.1)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "var(--bg-secondary)";
            e.currentTarget.style.transform = "scale(1)";
          }}
          title="Settings"
        />
      </div>

      {/* Profile Header: Icon and Username */}
      <div style={profileHeaderStyle}>
        {/* Profile Icon - Click to Change */}
        <div
          style={profileIconWrapperStyle}
          onClick={() => setShowAvatarModal(true)}
          onMouseEnter={(e) => {
            e.currentTarget.querySelector('img').style.borderColor = "#007bff";
            e.currentTarget.style.transform = "scale(1.05)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.querySelector('img').style.borderColor = "var(--border-color)";
            e.currentTarget.style.transform = "scale(1)";
          }}
          title="Click to change avatar"
        >
          <img
            src={avatarOptions[profilePicture] || avatarOptions[0]}
            alt="Profile avatar"
            style={profileIconLargeStyle}
          />
        </div>

        {/* Username Section */}
        <div style={usernameContainerStyle}>
          {!isEditingUsername ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: "15px", flexWrap: "wrap" }}>
                <span style={{ ...usernameTextStyle, fontSize: "clamp(20px, 5vw, 32px)" }}>
                  {isAnonymous ? "Anonymous User" : (username || "Anonymous Student")}
                </span>
                {!isAnonymous && (
                  <button
                    style={editButtonStyle}
                    onClick={handleUsernameEdit}
                  >
                    Edit
                  </button>
                )}
              </div>
              
              {/* Anonymous Toggle */}
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "5px" }}>
                <div 
                  onClick={handleToggleAnonymous}
                  style={{
                    width: "40px",
                    height: "20px",
                    backgroundColor: isAnonymous ? "#007bff" : "#ccc",
                    borderRadius: "10px",
                    position: "relative",
                    cursor: "pointer",
                    transition: "all 0.3s ease",
                    border: "1px solid var(--border-color)"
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
                    boxShadow: "0 1px 3px rgba(0,0,0,0.2)"
                  }} />
                </div>
                <span style={{ fontSize: "14px", fontWeight: "500", color: "var(--text-secondary)" }}>
                  Anonymous Mode {isAnonymous ? "Enabled" : "Disabled"}
                </span>
              </div>

              <p style={{ fontSize: "14px", color: "var(--text-secondary)", margin: 0, marginTop: "5px" }}>
                This is how you'll appear to other users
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
                    style={{
                      ...usernameTextStyle,
                      fontSize: "clamp(18px, 4.5vw, 24px)",
                      border: `2px solid ${usernameError ? "#ff4d4d" : theme === "dark" ? "#444" : "#ddd"}`,
                      borderRadius: "8px",
                      padding: "4px 12px",
                      backgroundColor: theme === "dark" ? "#1a1a1a" : "#f5f5f5",
                      color: usernameError ? "#ff4d4d" : "var(--text-primary)",
                      width: "100%",
                      maxWidth: "300px",
                      outline: "none",
                      transition: "border-color 0.2s ease"
                    }}
                    placeholder="Enter username"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleUsernameSave();
                      if (e.key === "Escape") handleUsernameCancel();
                    }}
                  />
                  {usernameError && (
                    <div style={{
                      color: "#ff4d4d",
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
                    style={{
                      ...editButtonStyle,
                      backgroundColor: "#007bff",
                      color: "white",
                      border: "none"
                    }}
                    onClick={handleUsernameSave}
                    disabled={loading}
                  >
                    {loading ? "..." : "Save"}
                  </button>
                  <button
                    style={{
                      ...editButtonStyle,
                      backgroundColor: theme === "dark" ? "#333" : "#eee",
                      color: "var(--text-primary)",
                      border: "none"
                    }}
                    onClick={handleUsernameCancel}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              </div>
              <p style={{ fontSize: "14px", color: "var(--text-secondary)", margin: 0 }}>
                Choose a username that represents you
              </p>
            </>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={tabContainerStyle}>
        <button
          style={tabStyle(activeTab === "favorites")}
          onClick={() => setActiveTab("favorites")}
        >
          Favorites
        </button>
        <button
          style={tabStyle(activeTab === "posts")}
          onClick={() => setActiveTab("posts")}
        >
          My Posts
        </button>
        <button
          style={tabStyle(activeTab === "votes")}
          onClick={() => setActiveTab("votes")}
        >
          My Votes
        </button>
        <button
          style={tabStyle(activeTab === "notifications")}
          onClick={() => setActiveTab("notifications")}
        >
          Notifications
        </button>
        <button
          style={tabStyle(activeTab === "calendar")}
          onClick={() => setActiveTab("calendar")}
        >
          Calendar
        </button>
        <button
          style={tabStyle(activeTab === "settings")}
          onClick={() => setActiveTab("settings")}
        >
          Summary
        </button>
      </div>

      {/* Content based on active tab */}
      <div style={{ minHeight: "300px" }}>
        {/* Tab Content */}
        <div style={{ padding: "0" }}>
          {activeTab === "favorites" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div style={sectionStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                  <h2 style={{ ...sectionTitleStyle, marginBottom: 0 }}>My Favorite Spots</h2>
                  <div className="view-toggle-container">
                    <button
                      className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                      onClick={() => handleViewModeChange('list')}
                      aria-label="List view"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
                    </button>
                    <button
                      className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                      onClick={() => handleViewModeChange('grid')}
                      aria-label="Grid view"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
                    </button>
                  </div>
                </div>
                <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginBottom: "15px" }}>
                  You'll get notifications when others post about these locations.
                </p>

                {!user ? (
                  <div style={{ color: "var(--text-secondary)", fontSize: "14px", fontStyle: "italic" }}>
                    Sign in to favorite spots.
                  </div>
                ) : favLoading ? (
                  <div style={{ color: "var(--text-secondary)", fontSize: "14px" }}>Loading favorites...</div>
                ) : favorites.length === 0 ? (
                  <div style={{ color: "var(--text-secondary)", fontSize: "14px", fontStyle: "italic" }}>
                    No favorites yet. Start favoriting spots to get updates!
                  </div>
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
            <div style={{ display: "flex", flexDirection: "column", gap: "15px", padding: "10px" }}>
              {userPosts.length > 0 ? (
                userPosts.map(post => (
                  <FeedCard key={post.id} post={post} />
                ))
              ) : (
                <div style={{ textAlign: "center", padding: "40px", color: "var(--text-secondary)" }}>
                  <p>You haven't posted anything yet.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === "votes" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "15px", padding: "10px" }}>
              {upvotedPosts.length > 0 ? (
                upvotedPosts.map(post => (
                  <FeedCard key={post.id} post={post} />
                ))
              ) : (
                <div style={{ textAlign: "center", padding: "40px", color: "var(--text-secondary)" }}>
                  <p>You haven't upvoted any posts yet.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === "settings" && (
            <div style={sectionStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                <h2 style={{ ...sectionTitleStyle, marginBottom: 0 }}>My Favorite Spots</h2>
                <div className="view-toggle-container">
                  <button
                    className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                    onClick={() => handleViewModeChange('list')}
                    aria-label="List view"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
                  </button>
                  <button
                    className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                    onClick={() => handleViewModeChange('grid')}
                    aria-label="Grid view"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
                  </button>
                </div>
              </div>
              <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginBottom: "15px" }}>
                You'll get notifications when others post about these locations.
              </p>

              {!user ? (
                <div style={{ color: "var(--text-secondary)", fontSize: "14px", fontStyle: "italic" }}>
                  Sign in to favorite spots.
                </div>
              ) : favLoading ? (
                <div style={{ color: "var(--text-secondary)", fontSize: "14px" }}>Loading favorites...</div>
              ) : favorites.length === 0 ? (
                <div style={{ color: "var(--text-secondary)", fontSize: "14px", fontStyle: "italic" }}>
                  No favorites yet. Start favoriting spots to get updates!
                </div>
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
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications Tab */}
        {activeTab === "notifications" && (
          <div style={sectionStyle}>
            <h2 style={sectionTitleStyle}>Notifications</h2>
            {user ? (
              <NotificationList />
            ) : (
              <div style={{ color: "var(--text-secondary)", fontSize: "14px", fontStyle: "italic" }}>
                Sign in to view your notifications.
              </div>
            )}
          </div>
        )}

        {/* Calendar Tab */}
        {activeTab === "calendar" && (
          <div style={sectionStyle}>
            <CalendarTab />
          </div>
        )}
      </div>

      {/* Settings Modal */}
      {showSettingsModal && (
        <div style={modalOverlayStyle} onClick={() => setShowSettingsModal(false)}>
          <div
            style={{
              ...modalContentStyle,
              maxWidth: "600px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={modalTitleStyle}>Settings</h2>

            {/* Account Section */}
            <div style={{ ...sectionStyle, marginBottom: "20px" }}>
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
                    style={{ ...buttonStyle, marginTop: "15px", backgroundColor: "#dc3545" }}
                    onClick={handleSignOut}
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <div style={infoBoxStyle}>
                    <strong>Anonymous User ID:</strong>
                    <br />
                    {clientId ? (
                      <code style={{ fontSize: "12px", wordBreak: "break-all" }}>
                        {clientId}
                      </code>
                    ) : (
                      "Loading..."
                    )}
                  </div>
                  <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginTop: "10px" }}>
                    StudySphere uses anonymous identifiers to track your activity without
                    requiring login. Your data is stored locally and on our secure servers.
                  </p>
                  <button
                    style={{ ...buttonStyle, marginTop: "15px" }}
                    onClick={() => setShowSignInModal(true)}
                  >
                    Sign In / Create Account
                  </button>
                </>
              )}
            </div>

            {/* Preferences Section */}
            <div style={sectionStyle}>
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
                  style={{
                    ...toggleSwitchStyle,
                    backgroundColor: preferences.notifications ? "#28a745" : "#ccc",
                  }}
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

            {/* Help & Legal Buttons */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
              <button
                style={{ ...buttonStyle, backgroundColor: "#6c757d" }}
                onClick={() => setShowPrivacy(true)}
              >
                Privacy Policy
              </button>
              <button
                style={{ ...buttonStyle, backgroundColor: "#6c757d" }}
                onClick={() => setShowTerms(true)}
              >
                Terms of Service
              </button>
            </div>

            <button
              style={closeButtonStyle}
              onClick={() => setShowSettingsModal(false)}
            >
              Close Settings
            </button>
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
              onMouseOver={(e) => (e.target.style.backgroundColor = "#5a6268")}
              onMouseOut={(e) => (e.target.style.backgroundColor = "#6c757d")}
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
                • Post sexually explicit, pornographic, or obscene content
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
              onMouseOver={(e) => (e.target.style.backgroundColor = "#5a6268")}
              onMouseOut={(e) => (e.target.style.backgroundColor = "#6c757d")}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Sign In Modal */}
      {showSignInModal && (
        <div style={modalOverlayStyle} onClick={handleCloseModal}>
          <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
            <h2 style={modalTitleStyle}>{isSigningUp ? "Create Account" : "Sign In"}</h2>
            <form onSubmit={isSigningUp ? handleSignUp : handleSignInSubmit}>
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ ...inputStyle, width: "100%", marginBottom: "10px" }}
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ ...inputStyle, width: "100%", marginBottom: "10px" }}
              />
              {isSigningUp && (
                <input
                  type="password"
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{ ...inputStyle, width: "100%", marginBottom: "10px" }}
                />
              )}
              {error && <p style={{ color: "#dc3545", fontSize: "14px" }}>{error}</p>}
              <div style={{ display: "flex", gap: "10px" }}>
                <button type="submit" style={buttonStyle}>
                  {loading ? "Processing..." : isSigningUp ? "Sign Up" : "Sign In"}
                </button>
                <button type="button" onClick={() => setIsSigningUp(!isSigningUp)} style={{ ...buttonStyle, backgroundColor: "#6c757d" }}>
                  {isSigningUp ? "Back to Sign In" : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Auth Required Modal */}
      <AuthRequiredModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        message="Sign in to change your username."
      />
    </div>
  );
}
