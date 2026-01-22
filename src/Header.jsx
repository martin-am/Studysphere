// src/Header.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signIn, signUp, signOut, getCurrentUser } from "./services/authService";
import { supabase } from "./supabaseClient";

export default function Header() {
  const navigate = useNavigate();
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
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
    maxWidth: "400px",
    width: "90%",
    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
  };

  const modalTitleStyle = {
    fontSize: "24px",
    fontWeight: "bold",
    color: "var(--text-primary)",
    marginBottom: "15px",
    marginTop: 0,
  };

  const modalTextStyle = {
    fontSize: "14px",
    color: "var(--text-secondary)",
    marginBottom: "20px",
    lineHeight: "1.6",
  };

  const buttonGroupStyle = {
    display: "flex",
    gap: "10px",
  };

  const cancelButtonStyle = {
    flex: 1,
    padding: "12px",
    backgroundColor: "#6c757d",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
  };

  const loginButtonStyle = {
    flex: 1,
    padding: "12px",
    backgroundColor: "#007bff",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
  };

  const inputStyle = {
    width: "100%",
    padding: "10px 12px",
    border: "1px solid var(--border-color)",
    borderRadius: "6px",
    fontSize: "14px",
    boxSizing: "border-box",
    backgroundColor: "var(--bg-primary)",
    color: "var(--text-primary)",
    marginBottom: "12px",
  };

  const errorMessageStyle = {
    color: "#dc3545",
    fontSize: "12px",
    marginBottom: "12px",
    padding: "8px",
    backgroundColor: "#f8d7da",
    borderRadius: "4px",
    border: "1px solid #f5c6cb",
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

      {showSignInModal && (
        <div style={modalOverlayStyle} onClick={handleCloseModal}>
          <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
            <h2 style={modalTitleStyle}>
              {isSigningUp ? "Create Account" : "Sign In"}
            </h2>
            <p style={modalTextStyle}>
              {isSigningUp
                ? "Create a new account to access all features"
                : "Sign in to your account to unlock full features"}
            </p>

            {error && <div style={errorMessageStyle}>{error}</div>}

            <form onSubmit={isSigningUp ? handleSignUp : handleSignInSubmit}>
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={inputStyle}
                disabled={loading}
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={inputStyle}
                disabled={loading}
              />
              {isSigningUp && (
                <input
                  type="password"
                  placeholder="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={inputStyle}
                  disabled={loading}
                />
              )}

              <div style={buttonGroupStyle}>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  style={cancelButtonStyle}
                  disabled={loading}
                  onMouseOver={(e) => (e.target.style.backgroundColor = "#5a6268")}
                  onMouseOut={(e) => (e.target.style.backgroundColor = "#6c757d")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={loginButtonStyle}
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
    </>
  );
}
