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

  const headerStyle = {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    height: "var(--header-height, 60px)",
    backgroundColor: "var(--bg-primary)",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: "20px",
    paddingRight: "20px",
    borderBottom: "1px solid var(--border-color)",
    zIndex: 2001,
    boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
  };

  const titleStyle = {
    fontSize: "24px",
    fontWeight: 700,
    color: "var(--text-primary)",
    margin: 0,
    letterSpacing: "-0.5px",
  };

  const signInButtonStyle = {
    padding: "8px 16px",
    backgroundColor: "#007bff",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
    transition: "background-color 0.2s ease",
  };

  // Check for existing user on mount & listen for changes
  useEffect(() => {
    // Initial check
    getCurrentUser().then(user => setUser(user));

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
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
              style={{
                ...signInButtonStyle,
                backgroundColor: "#28a745", // Green for success/signed in state
                cursor: "default"
              }}
              onClick={() => { }} // Do nothing or navigate to profile
              title={`Signed in as ${user.email}`}
            >
              Signed In
            </button>
            <button
              style={{
                ...signInButtonStyle,
                backgroundColor: "transparent",
                color: "var(--text-secondary)",
                border: "1px solid var(--border-color)",
                padding: "8px 12px"
              }}
              onClick={handleSignOut}
              onMouseOver={(e) => {
                e.target.style.backgroundColor = "var(--bg-secondary)";
                e.target.style.color = "#dc3545";
                e.target.style.borderColor = "#dc3545";
              }}
              onMouseOut={(e) => {
                e.target.style.backgroundColor = "transparent";
                e.target.style.color = "var(--text-secondary)";
                e.target.style.borderColor = "var(--border-color)";
              }}
            >
              Sign Out
            </button>
          </div>
        ) : (
          <button
            style={signInButtonStyle}
            onClick={() => setShowSignInModal(true)}
            onMouseOver={(e) => (e.target.style.backgroundColor = "#0056b3")}
            onMouseOut={(e) => (e.target.style.backgroundColor = "#007bff")}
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
