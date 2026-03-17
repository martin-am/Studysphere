// src/pages/ResetPasswordPage.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { useTheme } from "../ThemeContext";

export default function ResetPasswordPage() {
    const navigate = useNavigate();
    const { theme } = useTheme();
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    // Ensure user is redirected if they reach this page without a session (e.g., refresh or direct link without recovery token)
    useEffect(() => {
        const checkSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                // If no session, they might have clicked an expired link or just navigated here
                // Supabase handles the recovery token automatically and creates a session
                // if the link is valid.
                console.log("No active session found on reset page.");
            }
        };
        checkSession();
    }, []);

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");

        if (!password.trim()) {
            setError("New password is required");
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
        const { error } = await supabase.auth.updateUser({
            password: password
        });
        setLoading(false);

        if (error) {
            setError(error.message);
        } else {
            setMessage("Password updated successfully! You will be redirected to the sign-in page.");
            setTimeout(() => {
                navigate("/profile"); // Profile page has the sign-in modal logic
            }, 3000);
        }
    };

    const containerStyle = {
        maxWidth: "400px",
        margin: "100px auto",
        padding: "30px",
        backgroundColor: "var(--bg-secondary)",
        borderRadius: "12px",
        boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
        border: "1px solid var(--border-color)",
        textAlign: "center"
    };

    const titleStyle = {
        fontSize: "24px",
        fontWeight: "bold",
        color: "var(--text-primary)",
        marginBottom: "15px"
    };

    const textStyle = {
        fontSize: "14px",
        color: "var(--text-secondary)",
        marginBottom: "25px",
        lineHeight: "1.6"
    };

    const inputStyle = {
        width: "100%",
        padding: "12px 15px",
        border: "1px solid var(--border-color)",
        borderRadius: "8px",
        fontSize: "16px",
        boxSizing: "border-box",
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
        marginBottom: "15px",
        outline: "none",
        transition: "border-color 0.2s ease"
    };

    const buttonStyle = {
        width: "100%",
        padding: "14px",
        backgroundColor: "#007bff",
        color: "white",
        border: "none",
        borderRadius: "8px",
        cursor: "pointer",
        fontSize: "16px",
        fontWeight: "600",
        transition: "all 0.2s ease"
    };

    const errorStyle = {
        color: "#dc3545",
        fontSize: "14px",
        marginBottom: "15px",
        padding: "10px",
        backgroundColor: "rgba(220, 53, 69, 0.1)",
        borderRadius: "6px",
        border: "1px solid rgba(220, 53, 69, 0.2)"
    };

    const successStyle = {
        color: "#28a745",
        fontSize: "14px",
        marginBottom: "15px",
        padding: "10px",
        backgroundColor: "rgba(40, 167, 69, 0.1)",
        borderRadius: "6px",
        border: "1px solid rgba(40, 167, 69, 0.2)"
    };

    return (
        <div style={containerStyle}>
            <h2 style={titleStyle}>Reset Your Password</h2>
            <p style={textStyle}>Please enter your new password below.</p>

            {error && <div style={errorStyle}>{error}</div>}
            {message && <div style={successStyle}>{message}</div>}

            {!message && (
                <form onSubmit={handleResetPassword}>
                    <input
                        type="password"
                        placeholder="New Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        style={inputStyle}
                        disabled={loading}
                        required
                    />
                    <input
                        type="password"
                        placeholder="Confirm New Password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        style={inputStyle}
                        disabled={loading}
                        required
                    />
                    <button 
                        type="submit" 
                        style={{
                            ...buttonStyle,
                            opacity: loading ? 0.7 : 1,
                            cursor: loading ? "not-allowed" : "pointer"
                        }}
                        disabled={loading}
                        onMouseOver={(e) => !loading && (e.target.style.backgroundColor = "#0056b3")}
                        onMouseOut={(e) => !loading && (e.target.style.backgroundColor = "#007bff")}
                    >
                        {loading ? "Updating..." : "Update Password"}
                    </button>
                </form>
            )}
        </div>
    );
}
