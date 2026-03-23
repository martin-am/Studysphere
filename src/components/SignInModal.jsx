import { useState } from "react";
import { signIn, signUp, resetPassword, checkUserExists } from "../services/authService";
import { useNotifications } from "../features/profile/hooks/useNotifications";

export default function SignInModal({ isOpen, onClose, onSuccess }) {
    const { showToast } = useNotifications();
    const [isSigningUp, setIsSigningUp] = useState(false);
    const [isForgotPassword, setIsForgotPassword] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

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
            
            // Trigger in-app Toast
            showToast("Verify your email to continue!", "success");

            // Trigger Browser Notification
            if ("Notification" in window) {
                if (Notification.permission === "granted") {
                    new Notification("StudySphere: Check your email", {
                        body: "A verification link has been sent to your inbox. Please confirm to sign in.",
                        icon: "/PawIcon.png"
                    });
                } else if (Notification.permission !== "denied") {
                    Notification.requestPermission().then(permission => {
                        if (permission === "granted") {
                            new Notification("StudySphere: Check your email", {
                                body: "A verification link has been sent to your inbox. Please confirm to sign in.",
                                icon: "/PawIcon.png"
                            });
                        }
                    });
                }
            }

            resetForm();
            // We DO NOT call onSuccess or onClose here to keep the user on the "signed out" view
            // but we can switch back to the Sign In view (un-toggling isSigningUp)
            setIsSigningUp(false); 
        }
    };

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

        // Check if user exists first to give a better error message
        const userExists = await checkUserExists(email);
        if (!userExists) {
            setLoading(false);
            setError("No account found with this email. Please create an account.");
            return;
        }

        const result = await signIn(email, password);
        setLoading(false);

        if (!result.success) {
            // Check for specific Supabase error for wrong password
            if (result.error.includes("Invalid login credentials")) {
                setError("Incorrect password. Please try again or reset your password.");
            } else {
                setError(result.error);
            }
        } else {
            setError("");
            alert(result.message);
            resetForm();
            if (onSuccess) onSuccess(result.data.user);
            onClose(); // Close modal on success
        }
    };

    const handleForgotPassword = async (e) => {
        e.preventDefault();
        setError("");

        if (!email.trim()) {
            setError("Email is required");
            return;
        }

        setLoading(true);

        // Check if user exists first
        const userExists = await checkUserExists(email);

        if (!userExists) {
            setLoading(false);
            setError("No account found with this email. Please create an account.");
            return;
        }

        const result = await resetPassword(email);
        setLoading(false);

        if (!result.success) {
            setError(result.error);
        } else {
            setError("");
            alert(result.message);
            setIsForgotPassword(false);
        }
    };

    const resetForm = () => {
        setEmail("");
        setPassword("");
        setConfirmPassword("");
        setIsSigningUp(false);
        setIsForgotPassword(false);
        setError("");
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    // Styles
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

    return (
        <div style={modalOverlayStyle} onClick={handleClose}>
            <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
                <h2 style={modalTitleStyle}>
                    {isForgotPassword ? "Reset Password" : (isSigningUp ? "Create Account" : "Sign In")}
                </h2>
                <p style={modalTextStyle}>
                    {isForgotPassword
                        ? "Enter your email to receive a password reset link"
                        : (isSigningUp
                            ? "Create a new account to access all features"
                            : "Sign in to your account to unlock full features")}
                </p>

                {error && <div style={errorMessageStyle}>{error}</div>}

                <form onSubmit={isForgotPassword ? handleForgotPassword : (isSigningUp ? handleSignUp : handleSignInSubmit)}>
                    <input
                        type="email"
                        placeholder="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        style={inputStyle}
                        disabled={loading}
                    />
                    {!isForgotPassword && (
                        <>
                            <input
                                type="password"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                style={inputStyle}
                                disabled={loading}
                            />
                            {!isSigningUp && !isForgotPassword && (
                                <div style={{ textAlign: "right", marginBottom: "12px", marginTop: "-4px" }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsForgotPassword(true);
                                            setError("");
                                        }}
                                        style={{ background: "none", border: "none", color: "#007bff", cursor: "pointer", fontSize: "12px", padding: 0 }}
                                    >
                                        Forgot password?
                                    </button>
                                </div>
                            )}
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
                        </>
                    )}

                    <div style={buttonGroupStyle}>
                        <button
                            type="button"
                            onClick={handleClose}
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
                            {loading ? (isForgotPassword ? "Sending..." : (isSigningUp ? "Creating..." : "Signing In...")) : (isForgotPassword ? "Send Reset Link" : (isSigningUp ? "Create Account" : "Sign In"))}
                        </button>
                    </div>
                </form>

                <p style={{ textAlign: "center", fontSize: "13px", color: "var(--text-secondary)", marginTop: "15px" }}>
                    {isForgotPassword ? (
                        <button
                            onClick={() => {
                                setIsForgotPassword(false);
                                setError("");
                            }}
                            type="button"
                            style={{ background: "none", border: "none", color: "#007bff", cursor: "pointer", fontWeight: "600", fontSize: "13px" }}
                        >
                            Back to Sign In
                        </button>
                    ) : (
                        <>
                            {isSigningUp ? "Already have an account? " : "Don't have an account? "}
                            <button
                                onClick={() => {
                                    setIsSigningUp(!isSigningUp);
                                    setError("");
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
                        </>
                    )}
                </p>
            </div>
        </div>
    );
}
