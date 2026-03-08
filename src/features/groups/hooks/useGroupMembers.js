// src/hooks/useGroupMembers.js
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../supabaseClient';
import {
    removeMember as removeMemberService,
    muteMember as muteMemberService,
    promoteToAdmin as promoteToAdminService,
    demoteToMember as demoteToMemberService
} from '../services/groupService';

/**
 * Custom hook for managing group members with real-time updates
 * @param {string} groupId - The group UUID
 */
export function useGroupMembers(groupId) {
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchMembers = useCallback(async () => {
        if (!groupId) return;

        try {
            setLoading(true);

            const { data, error } = await supabase
                .from('group_members')
                .select('*')
                .eq('group_id', groupId)
                .in('status', ['active', 'muted'])
                .order('joined_at', { ascending: true });

            if (error) {
                console.error('Error fetching members:', error);
                return;
            }

            setMembers(data || []);
        } catch (err) {
            console.error('Error in fetchMembers:', err);
        } finally {
            setLoading(false);
        }
    }, [groupId]);

    // Initial fetch
    useEffect(() => {
        fetchMembers();
    }, [fetchMembers]);

    // Real-time subscription for member changes
    useEffect(() => {
        if (!groupId) return;

        const channel = supabase
            .channel(`group_members:${groupId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'group_members',
                    filter: `group_id=eq.${groupId}`,
                },
                () => {
                    // Re-fetch on any member change
                    fetchMembers();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [groupId, fetchMembers]);

    const removeMember = useCallback(async (userId) => {
        try {
            await removeMemberService(groupId, userId);
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [groupId]);

    const muteMember = useCallback(async (userId) => {
        try {
            await muteMemberService(groupId, userId);
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [groupId]);

    const promoteToAdmin = useCallback(async (userId) => {
        try {
            await promoteToAdminService(groupId, userId);
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [groupId]);

    const demoteToMember = useCallback(async (userId) => {
        try {
            await demoteToMemberService(groupId, userId);
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [groupId]);

    return {
        members,
        loading,
        removeMember,
        muteMember,
        promoteToAdmin,
        demoteToMember,
        refresh: fetchMembers,
    };
}
