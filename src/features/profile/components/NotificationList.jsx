// src/components/NotificationList.jsx
import { useNotifications } from "../../../features/profile/hooks/useNotifications.jsx";
import { supabase } from "../../../supabaseClient";
import { useNavigate } from "react-router-dom";
import AmenityIcon from "../../../features/spots/components/AmenityIcon";

export default function NotificationList() {
    const { notifications, unreadCount, markAsRead, markAllAsRead, loading } = useNotifications();
    const navigate = useNavigate();

    const handleNotificationClick = async (notif) => {
        if (!notif.is_read) {
            await markAsRead(notif.id);
        }
        if (notif.related_post_id) {
            navigate("/feed"); // Or a specific post view if implemented
        }
    };

    if (loading) {
        return <div style={{ color: "var(--text-secondary)", fontSize: "14px", padding: "10px" }}>Loading notifications...</div>;
    }

    if (notifications.length === 0) {
        return (
            <div style={{
                textAlign: "center",
                padding: "30px 10px",
                color: "var(--text-secondary)",
                fontSize: "14px",
                fontStyle: "italic"
            }}>
                No notifications yet.
            </div>
        );
    }

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-primary)" }}>
                    Notifications ({unreadCount})
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                    {/* Only show Enable Push if supported and not granted */}
                    {('Notification' in window) && Notification.permission === 'default' && (
                        <button
                            onClick={() => {
                                if ('Notification' in window) {
                                    Notification.requestPermission().then(permission => {
                                        if (permission === 'granted') {
                                            new Notification("Notifications Enabled!", {
                                                body: "You will now receive updates instantly.",
                                                icon: "/icon.png"
                                            });
                                        }
                                    });
                                }
                            }}
                            style={{
                                background: "var(--bg-secondary)",
                                border: "1px solid var(--border-color)",
                                color: "var(--text-primary)",
                                fontSize: "11px",
                                cursor: "pointer",
                                padding: "4px 8px",
                                borderRadius: "6px"
                            }}
                        >
                            Enable Push
                        </button>
                    )}
                    {unreadCount > 0 && (
                        <button
                            onClick={markAllAsRead}
                            style={{
                                background: "none",
                                border: "none",
                                color: "#007bff",
                                fontSize: "12px",
                                cursor: "pointer",
                                padding: "4px"
                            }}
                        >
                            Mark all as read
                        </button>
                    )}
                </div>
            </div>

            <div style={{ maxHeight: "300px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px" }}>
                {notifications.map(notif => (
                    <div
                        key={notif.id}
                        onClick={() => handleNotificationClick(notif)}
                        style={{
                            padding: "12px",
                            backgroundColor: notif.is_read ? "var(--bg-secondary)" : "rgba(0,123,255,0.05)",
                            borderRadius: "12px",
                            border: `1px solid ${notif.is_read ? "var(--border-color)" : "rgba(0,123,255,0.2)"}`,
                            cursor: "pointer",
                            position: "relative",
                            transition: "background 0.2s"
                        }}
                    >
                        {!notif.is_read && (
                            <div style={{
                                position: "absolute",
                                top: "12px",
                                right: "12px",
                                width: "8px",
                                height: "8px",
                                backgroundColor: "#ef4444",
                                borderRadius: "50%"
                            }} />
                        )}
                        <div style={{ fontSize: "14px", color: "var(--text-primary)", paddingRight: "15px", lineHeight: "1.4" }}>
                            {notif.content}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "4px" }}>
                            {new Date(notif.created_at).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
