import { useState, useEffect, createContext, useContext } from 'react';
import { supabase } from '../supabaseClient';

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [unreadCount, setUnreadCount] = useState(0);
    const [user, setUser] = useState(null);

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
            channel = supabase
                .channel(`public:notifications:user_id=eq.${user.id}`)
                .on('postgres_changes', {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${user.id}`
                }, (payload) => {
                    console.log("🔔 [Context] NOTIFICATION RECEIVED:", payload);
                    setNotifications(prev => [payload.new, ...prev]);
                    setUnreadCount(prev => prev + 1);

                    // Browser Push Notification
                    if (Notification.permission === "granted") {
                        const notif = payload.new;
                        new Notification("New Activity in StudySphere", {
                            body: notif.content,
                            icon: "/icon.png"
                        });
                    }
                })
                .subscribe((status) => {
                    console.log("🔔 [Context] Subscription Status:", status);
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
        isAuthed: !!user
    };

    return (
        <NotificationContext.Provider value={value}>
            {children}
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
