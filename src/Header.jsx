// src/Header.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signOut, getCurrentUser } from "./services/authService";
import { supabase } from "./supabaseClient";
import SignInModal from "./components/SignInModal";

export default function Header() {
  const navigate = useNavigate();
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [user, setUser] = useState(null);
  const [avatarIndex, setAvatarIndex] = useState(0);
  const avatarOptions = [
    "/profile-icons/avatar-0.png",
    "/profile-icons/avatar-1.png",
    "/profile-icons/avatar-2.png",
    "/profile-icons/avatar-3.png",
    "/profile-icons/avatar-4.png",
    "/profile-icons/avatar-5.png",
    "/profile-icons/avatar-6.png",
  ];

  const headerStyle = {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    height: "var(--header-height, 60px)",
    backgroundColor: "#0c2340",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: "20px",
    paddingRight: "20px",
    borderBottom: "none",
    zIndex: 2001,
    boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
  };

  const titleStyle = {
    fontSize: "24px",
    fontWeight: 700,
    color: "#ffffff",
    margin: 0,
    letterSpacing: "-0.5px",
  };

  const signInButtonStyle = {
    padding: "8px 16px",
    backgroundColor: "rgba(255,255,255,0.15)",
    color: "#ffffff",
    border: "1px solid rgba(255,255,255,0.3)",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
    transition: "all 0.2s ease",
  };

  const avatarButtonStyle = {
    width: "36px",
    height: "36px",
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.35)",
    backgroundColor: "rgba(255,255,255,0.12)",
    padding: 0,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  };

  const loadUserAvatar = async (authUser) => {
    if (!authUser) {
      setAvatarIndex(0);
      return;
    }

    const localAvatar = parseInt(localStorage.getItem("profilePicture"), 10);
    if (!Number.isNaN(localAvatar)) {
      setAvatarIndex(localAvatar);
    }

    const { data } = await supabase
      .from("users")
      .select("profile_picture_url")
      .eq("user_id", authUser.id)
      .maybeSingle();

    const dbAvatar = parseInt(data?.profile_picture_url, 10);
    if (!Number.isNaN(dbAvatar)) {
      setAvatarIndex(dbAvatar);
    }
  };

  // Check for existing user on mount & listen for changes
  useEffect(() => {
    // Initial check
    getCurrentUser().then(async (currentUser) => {
      setUser(currentUser);
      await loadUserAvatar(currentUser);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      loadUserAvatar(nextUser);
    });

    const handleAvatarUpdated = (event) => {
      const nextAvatar = Number(event?.detail?.avatarIndex);
      if (!Number.isNaN(nextAvatar)) {
        setAvatarIndex(nextAvatar);
      }
    };

    const handleWindowFocus = () => {
      const localAvatar = parseInt(localStorage.getItem("profilePicture"), 10);
      if (!Number.isNaN(localAvatar)) {
        setAvatarIndex(localAvatar);
      }
    };

    window.addEventListener("profile-avatar-updated", handleAvatarUpdated);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("profile-avatar-updated", handleAvatarUpdated);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, []);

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

  return (
    <>
      <div style={headerStyle}>
        <h1 style={titleStyle}>StudySphere</h1>
        {user ? (
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              type="button"
              style={avatarButtonStyle}
              onClick={() => navigate("/profile")}
              title={user.email ? `Signed in as ${user.email}` : "Go to profile"}
              aria-label="Open profile"
            >
              <img
                src={avatarOptions[avatarIndex] || avatarOptions[0]}
                alt="Profile avatar"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </button>
            <button
              style={{
                ...signInButtonStyle,
                backgroundColor: "transparent",
                color: "rgba(255,255,255,0.7)",
                border: "1px solid rgba(255,255,255,0.2)",
                padding: "8px 12px"
              }}
              onClick={handleSignOut}
              onMouseOver={(e) => {
                e.target.style.backgroundColor = "rgba(220,53,69,0.2)";
                e.target.style.color = "#ff8a8a";
                e.target.style.borderColor = "#dc3545";
              }}
              onMouseOut={(e) => {
                e.target.style.backgroundColor = "transparent";
                e.target.style.color = "rgba(255,255,255,0.7)";
                e.target.style.borderColor = "rgba(255,255,255,0.2)";
              }}
            >
              Sign Out
            </button>
          </div>
        ) : (
          <button
            style={signInButtonStyle}
            onClick={() => setShowSignInModal(true)}
            onMouseOver={(e) => (e.target.style.backgroundColor = "rgba(255,255,255,0.25)")}
            onMouseOut={(e) => (e.target.style.backgroundColor = "rgba(255,255,255,0.15)")}
          >
            Sign In
          </button>
        )}
      </div>

      <SignInModal
        isOpen={showSignInModal}
        onClose={() => setShowSignInModal(false)}
        onSuccess={(user) => {
          setUser(user);
          setShowSignInModal(false);
        }}
      />
    </>
  );
}
