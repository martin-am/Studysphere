import { useState } from "react";
import { signIn, signUp, resetPassword, checkUserExists } from "../services/authService";
import { useNotifications } from "../features/profile/hooks/useNotifications";
import "./SignInModal.css";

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

    return (
        <div className="sign-in-modal__overlay" onClick={handleClose} role="presentation">
            <div
                className="sign-in-modal__panel"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="sign-in-modal-title"
            >
                <h2 id="sign-in-modal-title" className="sign-in-modal__title">
                    {isForgotPassword ? "Reset Password" : (isSigningUp ? "Create Account" : "Sign In")}
                </h2>
                <p className="sign-in-modal__lead">
                    {isForgotPassword
                        ? "Enter your email to receive a password reset link"
                        : (isSigningUp
                            ? "Create a new account to access all features"
                            : "Sign in to your account to unlock full features")}
                </p>

                {error && <div className="sign-in-modal__error">{error}</div>}

                <form onSubmit={isForgotPassword ? handleForgotPassword : (isSigningUp ? handleSignUp : handleSignInSubmit)}>
                    <input
                        type="email"
                        placeholder="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="sign-in-modal__field"
                        disabled={loading}
                        autoComplete="email"
                    />
                    {!isForgotPassword && (
                        <>
                            <input
                                type="password"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="sign-in-modal__field"
                                disabled={loading}
                                autoComplete={isSigningUp ? "new-password" : "current-password"}
                            />
                            {!isSigningUp && !isForgotPassword && (
                                <div className="sign-in-modal__forgot-wrap">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsForgotPassword(true);
                                            setError("");
                                        }}
                                        className="sign-in-modal__link"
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
                                    className="sign-in-modal__field"
                                    disabled={loading}
                                    autoComplete="new-password"
                                />
                            )}
                        </>
                    )}

                    <div className="sign-in-modal__actions">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="sign-in-modal__btn sign-in-modal__btn--ghost"
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="sign-in-modal__btn sign-in-modal__btn--primary"
                            disabled={loading}
                        >
                            {loading ? (isForgotPassword ? "Sending..." : (isSigningUp ? "Creating..." : "Signing In...")) : (isForgotPassword ? "Send Reset Link" : (isSigningUp ? "Create Account" : "Sign In"))}
                        </button>
                    </div>
                </form>

                <p className="sign-in-modal__footer">
                    {isForgotPassword ? (
                        <button
                            onClick={() => {
                                setIsForgotPassword(false);
                                setError("");
                            }}
                            type="button"
                            className="sign-in-modal__link"
                        >
                            Back to Sign In
                        </button>
                    ) : (
                        <>
                            {isSigningUp ? "Already have an account? " : "Don't have an account? "}
                            <button
                                type="button"
                                onClick={() => {
                                    setIsSigningUp(!isSigningUp);
                                    setError("");
                                }}
                                className="sign-in-modal__link"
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
