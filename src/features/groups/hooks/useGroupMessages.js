// src/hooks/useGroupMessages.js
import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../../../supabaseClient';
import { getMessages, sendMessage as sendMessageService, sendFileMessage as sendFileMessageService } from '../../../features/groups/services/groupMessageService';
import { getGroupDisplayName } from '../utils/displayNames';

/**
 * Custom hook for real-time group messaging
 * @param {string} groupId - The group UUID to subscribe to
 */
export function useGroupMessages(groupId) {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [hasMore, setHasMore] = useState(true);
    const pageRef = useRef(0);

    const enrichMessagesWithProfiles = useCallback(async (inputMessages) => {
        const nextMessages = inputMessages || [];
        const senderIds = [...new Set(nextMessages.map((m) => m.sender_id).filter(Boolean))];
        if (senderIds.length === 0) return nextMessages;

        const { data: profiles, error } = await supabase
            .from('users')
            .select('user_id, display_name, is_anonymous')
            .in('user_id', senderIds);

        if (error) {
            console.error('Error fetching message sender profiles:', error);
            return nextMessages;
        }

        const profileMap = new Map((profiles || []).map((p) => [p.user_id, p]));
        return nextMessages.map((message) => {
            const profile = profileMap.get(message.sender_id);
            return {
                ...message,
                sender_name: getGroupDisplayName(profile, message.sender_id),
            };
        });
    }, []);

    // Fetch initial messages
    useEffect(() => {
        if (!groupId) return;

        let cancelled = false;

        const fetchInitial = async () => {
            try {
                setLoading(true);
                pageRef.current = 0;
                const data = await getMessages(groupId, 0);
                const enriched = await enrichMessagesWithProfiles(data);
                if (!cancelled) {
                    setMessages(enriched);
                    setHasMore(enriched.length === 50);
                }
            } catch (err) {
                console.error('Error loading messages:', err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchInitial();

        return () => { cancelled = true; };
    }, [groupId]);

    // Subscribe to real-time inserts
    useEffect(() => {
        if (!groupId) return;

        const channel = supabase
            .channel(`group_messages:${groupId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'group_messages',
                    filter: `group_id=eq.${groupId}`,
                },
                async (payload) => {
                    const [enrichedMessage] = await enrichMessagesWithProfiles([payload.new]);
                    setMessages((prev) => [...prev, (enrichedMessage || payload.new)]);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [groupId]);

    const loadMore = useCallback(async () => {
        if (!hasMore || loading) return;

        try {
            pageRef.current += 1;
            const data = await getMessages(groupId, pageRef.current);
            const enriched = await enrichMessagesWithProfiles(data);
            setMessages((prev) => [...enriched, ...prev]);
            setHasMore(enriched.length === 50);
        } catch (err) {
            console.error('Error loading more messages:', err);
        }
    }, [groupId, hasMore, loading, enrichMessagesWithProfiles]);

    const sendMessage = useCallback(async (content, replyTo = null) => {
        try {
            await sendMessageService(groupId, content, replyTo);
            // Real-time subscription will add the message automatically
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [groupId]);

    const sendFile = useCallback(async (file) => {
        try {
            await sendFileMessageService(groupId, file);
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [groupId]);

    return {
        messages,
        loading,
        hasMore,
        sendMessage,
        sendFile,
        loadMore,
    };
}
