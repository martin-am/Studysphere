import { useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import { useTheme } from "../ThemeContext";
import { useNotifications } from "../hooks/useNotifications.jsx";


export default function BottomNav({ isVisible = true }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [hoveredTab, setHoveredTab] = useState(null);
    const { theme } = useTheme();
    const { unreadCount } = useNotifications();

    // Derive isDarkMode from the theme string provided by useTheme
    const isDarkMode = theme === 'dark';

    const navTabs = [
        { path: "/feed", label: "Feed", icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/FeedIcon.png" },
        { path: "/", label: "Map", icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/HomeIconLight.png" },
        { path: "/calendar", label: "Calendar", icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23555'%3E%3Cpath d='M19 4h-1V2h-2v2H8V2H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zM5 8V6h14v2H5zm2 4h10v2H7v-2z'/%3E%3C/svg%3E" },
        { path: "/create", label: "Post", icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PostIcon.png" },
        { path: "/groups", label: "Groups", icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23555'%3E%3Cpath d='M12 12.75c1.63 0 3.07.39 4.24.9 1.08.48 1.76 1.56 1.76 2.73V18H6v-1.61c0-1.18.68-2.26 1.76-2.73 1.17-.52 2.61-.91 4.24-.91zM4 13c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm1.13 1.1c-.37-.06-.74-.1-1.13-.1-.99 0-1.93.21-2.78.58A2.01 2.01 0 000 16.43V18h4.5v-1.61c0-.83.23-1.61.63-2.29zM20 13c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm4 3.43c0-.81-.48-1.53-1.22-1.85A6.95 6.95 0 0020 14c-.39 0-.76.04-1.13.1.4.68.63 1.46.63 2.29V18H24v-1.57zM12 6c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3z'/%3E%3C/svg%3E" },
        { path: "/spots", label: "Spots", icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/FeedIconLight.png" },
        { path: "/profile", label: "Profile", icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PersonalIcon.png" },
    ];

    const activeTab = location.pathname === "/" ? "/" : location.pathname;

    // Dynamic Styles based on Theme
    const containerStyle = {
        position: "fixed",
        bottom: "20px",
        left: "50%",
        // Combine centering transform with visibility slide transform
        transform: isVisible ? "translateX(-50%) translateY(0)" : "translateX(-50%) translateY(200%)",
        width: "90%",
        maxWidth: "400px",
        // Light: White with 80% opacity. Dark: Dark Grey/Black with 85% opacity.
        backgroundColor: isDarkMode ? "rgba(20, 20, 20, 0.85)" : "rgba(255, 255, 255, 0.85)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderRadius: "24px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "10px 16px",
        boxShadow: isDarkMode
            ? "0 8px 32px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(0, 0, 0, 0.3)"
            : "0 8px 32px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.05)",
        border: isDarkMode
            ? "1px solid rgba(255, 255, 255, 0.08)"
            : "1px solid rgba(255, 255, 255, 0.4)",
        zIndex: 2000,
        // Add transform to transition for smooth slide up/down
        transition: "all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1), transform 0.4s cubic-bezier(0.32, 0.72, 0, 1)",
    };

    const itemStyle = (isActive, isHovered) => ({
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        position: "relative",
        padding: "8px",
        borderRadius: "16px",
        transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
        transform: isHovered ? "translateY(-4px)" : "translateY(0)",
        flex: 1,
    });

    const iconStyle = (isActive) => ({
        width: "24px",
        height: "24px",
        objectFit: "contain",
        transition: "transform 0.3s ease, filter 0.3s ease",
        transform: isActive ? "scale(1.1)" : "scale(1)",
        opacity: isActive ? 1 : 0.6,
        filter: isActive
            ? (isDarkMode ? "brightness(1.2)" : "none")
            : (isDarkMode ? "grayscale(100%) brightness(1.5)" : "grayscale(30%) contrast(0.9)"),
    });

    const labelStyle = (isActive) => ({
        fontSize: "10px",
        fontWeight: isActive ? "700" : "500",
        color: isActive
            ? (isDarkMode ? "#60a5fa" : "#007bff") // Lighter blue for dark mode
            : (isDarkMode ? "#d1d5db" : "#6c757d"), // Light grey for inactive
        marginTop: "4px",
        opacity: isActive ? 1 : 0.8,
        transition: "all 0.2s ease",
    });

    return (
        <div style={containerStyle}>
            {navTabs.map((tab) => {
                const isActive = activeTab === tab.path;
                const isHovered = hoveredTab === tab.path;

                return (
                    <div
                        key={tab.path}
                        style={itemStyle(isActive, isHovered)}
                        onClick={() => navigate(tab.path)}
                        onMouseEnter={() => setHoveredTab(tab.path)}
                        onMouseLeave={() => setHoveredTab(null)}
                    >
                        {/* Active Background Glow */}
                        {isActive && (
                            <div
                                style={{
                                    position: "absolute",
                                    top: "50%",
                                    left: "50%",
                                    transform: "translate(-50%, -50%)",
                                    width: "40px",
                                    height: "40px",
                                    backgroundColor: isDarkMode ? "rgba(96, 165, 250, 0.15)" : "rgba(0, 123, 255, 0.1)",
                                    borderRadius: "12px",
                                    zIndex: -1,
                                }}
                            />
                        )}

                        {/* Notification Badge on Profile */}
                        {tab.label === "Profile" && unreadCount > 0 && (
                            <div style={{
                                position: "absolute",
                                top: "8px",
                                right: "20%",
                                width: "16px",
                                height: "16px",
                                backgroundColor: "#ef4444",
                                color: "white",
                                borderRadius: "50%",
                                fontSize: "10px",
                                fontWeight: "700",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                border: isDarkMode ? "2px solid #141414" : "2px solid white",
                                zIndex: 10
                            }}>
                                {unreadCount > 9 ? "9+" : unreadCount}
                            </div>
                        )}

                        <img
                            src={tab.icon}
                            alt={tab.label}
                            style={iconStyle(isActive)}
                        />
                        <span style={labelStyle(isActive)}>{tab.label}</span>
                    </div>
                );
            })}
        </div>
    );
}
