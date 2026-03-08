import { useState, useEffect, createContext, useContext } from 'react';
import { supabase } from '../../../supabaseClient';

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [unreadCount, setUnreadCount] = useState(0);
    const [user, setUser] = useState(null);

    // --- NEW: Global Toast State ---
    const [toast, setToast] = useState(null); // { message, type }

    // Helper to show toast
    const showToast = (message, type = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    // 1. Monitor Auth State
    useEffect(() => {
        supabase.auth.getUser().then(({ data: { user } }) => {
            setUser(user);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user || null);
        });

        return () => subscription.unsubscribe();
    }, []);

    // 2. Manage Real-time Subscription
    useEffect(() => {
        let channel = null;

        if (user) {
            fetchNotifications();

            // Real-time subscription
            // Real-time subscription
            channel = supabase
                .channel('room-notifications')
                .on('postgres_changes', {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications'
                    // Removing explicit filter to rely on RLS/Client-side filtering
                }, (payload) => {
                    console.log("🔔 [Context] RAW EVENT RECEIVED:", payload);

                    // Client-side filter (Double safety)
                    if (payload.new.user_id !== user.id) {
                        console.log("🔔 [Context] Ignoring notification for another user:", payload.new.user_id);
                        return;
                    }

                    console.log("🔔 [Context] PROCESSING NOTIFICATION:", payload.new);
                    setNotifications(prev => [payload.new, ...prev]);
                    setUnreadCount(prev => prev + 1);

                    // A. Trigger In-App Toast (Always visible)
                    showToast(payload.new.content, 'info');

                    // B. Trigger Browser Notification (If supported and permitted)
                    if ('Notification' in window && Notification.permission === "granted") {
                        try {
                            new Notification("New Activity in StudySphere", {
                                body: payload.new.content,
                                icon: "https://ezzzhvzjhybvbhmdsobw.supabase.co/storage/v1/object/public/Icons/PawIcon.png"
                            });
                        } catch (e) {
                            console.error("Browser notification failed:", e);
                        }
                    } else if ('Notification' in window) {
                        console.log("🔔 [Context] Browser permission state:", Notification.permission);
                    }
                })
                .subscribe((status) => {
                    // Log Removed
                    // console.log("🔔 [Context] Subscription Status:", status);
                });

        } else {
            setNotifications([]);
            setUnreadCount(0);
            setLoading(false);
        }

        return () => {
            if (channel) supabase.removeChannel(channel);
        };
    }, [user]);

    const fetchNotifications = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching notifications:', error);
        } else {
            setNotifications(data || []);
            setUnreadCount((data || []).filter(n => !n.is_read).length);
        }
        setLoading(false);
    };

    const markAsRead = async (notificationId) => {
        if (!user) return;
        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('id', notificationId)
            .eq('user_id', user.id);

        if (!error) {
            setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        }
    };

    const markAllAsRead = async () => {
        if (!user) return;
        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('user_id', user.id)
            .eq('is_read', false);

        if (!error) {
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
            setUnreadCount(0);
        }
    };

    const value = {
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        loading,
        isAuthed: !!user,
        showToast // Exposed for manual testing/triggering
    };

    return (
        <NotificationContext.Provider value={value}>
            {children}
            {/* Global Toast Overlay */}
            {toast && (
                <div style={{
                    position: 'fixed',
                    top: '20px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: '#1f2937',
                    color: 'white',
                    padding: '12px 24px',
                    borderRadius: '12px',
                    zIndex: 9999, // Ensure it's on top of everything
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    fontWeight: '600',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    pointerEvents: 'none', // Let clicks pass through if needed, or remove to interact
                    animation: 'fadeInOut 3s ease-in-out'
                }}>
                    <span>🔔</span> {toast.message}
                </div>
            )}
            <style>{`
                @keyframes fadeInOut {
                    0% { opacity: 0; transform: translate(-50%, -20px); }
                    10% { opacity: 1; transform: translate(-50%, 0); }
                    90% { opacity: 1; transform: translate(-50%, 0); }
                    100% { opacity: 0; transform: translate(-50%, -20px); }
                }
            `}</style>
        </NotificationContext.Provider>
    );
}

// Hook to simply consume the context
// Hook to simply consume the context
export function useNotifications() {
    const context = useContext(NotificationContext);
    if (context === undefined) {
        console.error("useNotifications must be used within a NotificationProvider");
        // Return dummy data to prevent crash
        return {
            notifications: [],
            unreadCount: 0,
            markAsRead: () => { },
            markAllAsRead: () => { },
            loading: false,
            isAuthed: false
        };
    }
    return context;
}
