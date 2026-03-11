// src/ProfilePage.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "./ThemeContext";
import { signIn, signUp, signOut, getCurrentUser } from "./services/authService";
import { useFavorites } from "./hooks/useFavorites";
// import { studySpots } from "./studySpotsData"; // Removed static import
import { useSpots } from "./context/SpotsContext";
import NotificationList from "./components/NotificationList";
import SpotCard from "./components/SpotCard";
// import DataMigration from "./components/DataMigration"; // Removed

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
  const [username, setUsername] = useState("");
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [tempUsername, setTempUsername] = useState("");
  const [profilePicture, setProfilePicture] = useState(0);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [activeTab, setActiveTab] = useState("favorites");
  const [showSettingsModal, setShowSettingsModal] = useState(false);


  useEffect(() => {
    // Get the anonymous client ID from localStorage
    const id = localStorage.getItem("anon_client_uuid");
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
    };
    checkUser();
  }, []);

  const handlePreferenceChange = (key, value) => {
    const updatedPreferences = { ...preferences, [key]: value };
    setPreferences(updatedPreferences);
    localStorage.setItem("userPreferences", JSON.stringify(updatedPreferences));
  };

  const handleUsernameEdit = () => {
    setTempUsername(username);
    setIsEditingUsername(true);
  };

  const handleUsernameSave = () => {
    if (tempUsername.trim()) {
      setUsername(tempUsername.trim());
      localStorage.setItem("username", tempUsername.trim());
    }
    setIsEditingUsername(false);
  };

  const handleUsernameCancel = () => {
    setTempUsername("");
    setIsEditingUsername(false);
  };

  const handleProfilePictureChange = (picture) => {
    setProfilePicture(picture);
    localStorage.setItem("profilePicture", picture);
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
    maxWidth: "600px",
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

  const buttonHoverStyle = {
    ...buttonStyle,
    backgroundColor: "#0056b3",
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
  });

  const avatarContainerStyle = {
    display: "flex",
    justifyContent: "center",
    marginBottom: "20px",
  };

  const avatarStyle = {
    width: "120px",
    height: "120px",
    borderRadius: "50%",
    backgroundColor: "var(--bg-primary)",
    border: "3px solid var(--border-color)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "48px",
  };

  const avatarGridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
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
  });

  const usernameDisplayStyle = {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    justifyContent: "center",
    marginBottom: "20px",
  };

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
              <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                <span style={{ ...usernameTextStyle, fontSize: "32px" }}>
                  {username || "Anonymous User"}
                </span>
                <button
                  style={editButtonStyle}
                  onClick={handleUsernameEdit}
                  onMouseOver={(e) => (e.target.style.backgroundColor = "#0056b3")}
                  onMouseOut={(e) => (e.target.style.backgroundColor = "#007bff")}
                >
                  Edit
                </button>
              </div>
              <p style={{ fontSize: "14px", color: "var(--text-secondary)", margin: 0 }}>
                This is how you'll appear to other users
              </p>
            </>
          ) : (
            <>
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <input
                  type="text"
                  value={tempUsername}
                  onChange={(e) => setTempUsername(e.target.value)}
                  placeholder="Enter username"
                  style={{ ...inputStyle, flex: 1, maxWidth: "300px" }}
                  autoFocus
                />
                <button
                  style={{ ...editButtonStyle, backgroundColor: "#28a745" }}
                  onClick={handleUsernameSave}
                  onMouseOver={(e) => (e.target.style.backgroundColor = "#218838")}
                  onMouseOut={(e) => (e.target.style.backgroundColor = "#28a745")}
                >
                  Save
                </button>
                <button
                  style={{ ...editButtonStyle, backgroundColor: "#6c757d" }}
                  onClick={handleUsernameCancel}
                  onMouseOver={(e) => (e.target.style.backgroundColor = "#5a6268")}
                  onMouseOut={(e) => (e.target.style.backgroundColor = "#6c757d")}
                >
                  Cancel
                </button>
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
          style={tabStyle(activeTab === "notifications")}
          onClick={() => setActiveTab("notifications")}
        >
          Notifications
        </button>
        <button
          style={tabStyle(activeTab === "myposts")}
          onClick={() => setActiveTab("myposts")}
        >
          My Posts
        </button>
        <button
          style={tabStyle(activeTab === "upvotes")}
          onClick={() => setActiveTab("upvotes")}
        >
          My Upvotes
        </button>
      </div>

      {/* Favorites Tab */}
      {activeTab === "favorites" && (
        <div style={sectionStyle}>
          <h2 style={sectionTitleStyle}>My Favorite Spots</h2>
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
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: "16px",
              marginTop: "20px"
            }}>
              {favorites.map(favId => {
                const spot = studySpots.find(s => s.id === favId);
                if (!spot) return null;
                return (
                  <SpotCard
                    key={favId}
                    spot={spot}
                    onClick={() => navigate(`/spots/${spot.id}`)}
                    showLiveStatus={true}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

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

      {/* My Posts Tab */}
      {activeTab === "myposts" && (
        <div style={sectionStyle}>
          <h2 style={sectionTitleStyle}>My Posts</h2>
          <div style={{ color: "var(--text-secondary)", fontSize: "14px", fontStyle: "italic" }}>
            Your posts will appear here. This feature is coming soon!
          </div>
        </div>
      )}

      {/* My Upvotes Tab */}
      {activeTab === "upvotes" && (
        <div style={sectionStyle}>
          <h2 style={sectionTitleStyle}>My Upvotes</h2>
          <div style={{ color: "var(--text-secondary)", fontSize: "14px", fontStyle: "italic" }}>
            Posts you've upvoted will appear here. This feature is coming soon!
          </div>
        </div>
      )}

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
              onMouseOver={(e) => (e.target.style.backgroundColor = "#c82333")}
              onMouseOut={(e) => (e.target.style.backgroundColor = "#dc3545")}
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
              onMouseOver={(e) => (e.target.style.backgroundColor = "#0056b3")}
              onMouseOut={(e) => (e.target.style.backgroundColor = "#007bff")}
            >
              Sign In / Create Account
            </button>
          </>
        )}
      </div>

      {/* Preferences Section */}
      <div style={sectionStyle}>
        <h2 style={sectionTitleStyle}>Preferences</h2>

        {/* Theme Selection */}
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

        {/* Notifications Toggle */}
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
            title={preferences.notifications ? "Enabled" : "Disabled"}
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

      {/* Help & Support Section */}
      <div style={sectionStyle}>
        <h2 style={sectionTitleStyle}>Help & Support</h2>
        <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginBottom: "15px" }}>
          Have questions or feedback? We'd love to hear from you!
        </p>
        <button
          style={buttonStyle}
          onMouseOver={(e) => (e.target.style.backgroundColor = "#0056b3")}
          onMouseOut={(e) => (e.target.style.backgroundColor = "#007bff")}
        >
          Contact Support
        </button>
        <button
          style={{ ...buttonStyle, backgroundColor: "#6c757d" }}
          onMouseOver={(e) => (e.target.style.backgroundColor = "#5a6268")}
          onMouseOut={(e) => (e.target.style.backgroundColor = "#6c757d")}
        >
          Report an Issue
        </button>
      </div>

      {/* Legal Section */}
      <div style={sectionStyle}>
        <h2 style={sectionTitleStyle}>Legal</h2>
        <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginBottom: "15px" }}>
          Please review our privacy and terms to understand your rights and our policies.
        </p>
        <button
          style={linkButtonStyle}
          onClick={() => setShowPrivacy(true)}
          onMouseOver={(e) => {
            e.target.style.backgroundColor = "#007bff";
            e.target.style.color = "white";
          }}
          onMouseOut={(e) => {
            e.target.style.backgroundColor = "transparent";
            e.target.style.color = "#007bff";
          }}
        >
          Privacy Policy
        </button>
        <button
          style={linkButtonStyle}
          onClick={() => setShowTerms(true)}
          onMouseOver={(e) => {
            e.target.style.backgroundColor = "#007bff";
            e.target.style.color = "white";
          }}
          onMouseOut={(e) => {
            e.target.style.backgroundColor = "transparent";
            e.target.style.color = "#007bff";
          }}
        >
          Terms of Service
        </button>
      </div>

      {/* About Section */}
      <div style={sectionStyle}>
        <h2 style={sectionTitleStyle}>About StudySphere</h2>
        <p style={{ fontSize: "14px", color: "var(--text-secondary)" }}>
          StudySphere is a community-driven platform for discovering and sharing study
          locations. Version 1.0.0
        </p>
        <p style={{ fontSize: "12px", color: "#999", marginTop: "10px" }}>
          © 2024 StudySphere. All rights reserved.
        </p>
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
            <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginBottom: "20px" }}>
              Select an avatar that represents you
            </p>
            <div style={avatarGridStyle}>
              {avatarOptions.map((avatar, index) => (
                <div
                  key={index}
                  style={avatarOptionStyle(profilePicture === index)}
                  onClick={() => handleProfilePictureChange(index)}
                  title={`Avatar ${index + 1}`}
                >
                  <img
                    src={avatar}
                    alt={`Avatar option ${index + 1}`}
                    style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}
                  />
                </div>
              ))}
            </div>
            <button
              style={closeButtonStyle}
              onClick={() => setShowAvatarModal(false)}
              onMouseOver={(e) => (e.target.style.backgroundColor = "#5a6268")}
              onMouseOut={(e) => (e.target.style.backgroundColor = "#6c757d")}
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

            {/* Data Migration Tool Removed */}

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
          onClick={handleCloseModal}
        >
          <div
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderRadius: "12px",
              padding: "30px",
              maxWidth: "400px",
              width: "90%",
              boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: "24px", fontWeight: "bold", color: "var(--text-primary)", marginBottom: "15px", marginTop: 0 }}>
              {isSigningUp ? "Create Account" : "Sign In"}
            </h2>
            <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginBottom: "20px", lineHeight: "1.6" }}>
              {isSigningUp
                ? "Create a new account to access all features"
                : "Sign in to your account to unlock full features"}
            </p>

            {error && (
              <div style={{
                color: "#dc3545",
                fontSize: "12px",
                marginBottom: "12px",
                padding: "8px",
                backgroundColor: "#f8d7da",
                borderRadius: "4px",
                border: "1px solid #f5c6cb",
              }}>
                {error}
              </div>
            )}

            <form onSubmit={isSigningUp ? handleSignUp : handleSignInSubmit}>
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "1px solid var(--border-color)",
                  borderRadius: "6px",
                  fontSize: "14px",
                  boxSizing: "border-box",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-primary)",
                  marginBottom: "12px",
                }}
                disabled={loading}
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "1px solid var(--border-color)",
                  borderRadius: "6px",
                  fontSize: "14px",
                  boxSizing: "border-box",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-primary)",
                  marginBottom: "12px",
                }}
                disabled={loading}
              />
              {isSigningUp && (
                <input
                  type="password"
                  placeholder="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    border: "1px solid var(--border-color)",
                    borderRadius: "6px",
                    fontSize: "14px",
                    boxSizing: "border-box",
                    backgroundColor: "var(--bg-primary)",
                    color: "var(--text-primary)",
                    marginBottom: "12px",
                  }}
                  disabled={loading}
                />
              )}

              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="button"
                  onClick={handleCloseModal}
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
                  disabled={loading}
                  onMouseOver={(e) => (e.target.style.backgroundColor = "#5a6268")}
                  onMouseOut={(e) => (e.target.style.backgroundColor = "#6c757d")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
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
                  disabled={loading}
                  onMouseOver={(e) => (e.target.style.backgroundColor = "#0056b3")}
                  onMouseOut={(e) => (e.target.style.backgroundColor = "#007bff")}
                >
                  {loading ? (isSigningUp ? "Creating..." : "Signing In...") : (isSigningUp ? "Create Account" : "Sign In")}
                </button>
              </div>
            </form>

            <p style={{ textAlign: "center", fontSize: "13px", color: "var(--text-secondary)", marginTop: "15px" }}>
              {isSigningUp ? "Already have an account? " : "Don't have an account? "}
              <button
                onClick={() => {
                  setIsSigningUp(!isSigningUp);
                  setError("");
                  setEmail("");
                  setPassword("");
                  setConfirmPassword("");
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "#007bff",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "13px",
                }}
              >
                {isSigningUp ? "Sign In" : "Create Account"}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
