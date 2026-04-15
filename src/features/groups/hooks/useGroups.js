// src/hooks/useGroups.js
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../supabaseClient';
import {
    getPublicGroups,
    getMyGroups,
    createGroup as createGroupService,
    joinGroup as joinGroupService,
    joinGroupByCode as joinGroupByCodeService,
    leaveGroup as leaveGroupService,
    dissolveGroup as dissolveGroupService,
} from '../services/groupService';

/**
 * Custom hook for managing study groups
 */
export function useGroups() {
    const [myGroups, setMyGroups] = useState(() => {
        const cached = localStorage.getItem('myGroups');
        return cached ? JSON.parse(cached) : [];
    });
    const [publicGroups, setPublicGroups] = useState(() => {
        const cached = localStorage.getItem('publicGroups');
        return cached ? JSON.parse(cached) : [];
    });
    const [loading, setLoading] = useState(() => !(localStorage.getItem('myGroups') || localStorage.getItem('publicGroups')));
    const [error, setError] = useState(null);

    const fetchGroups = useCallback(async (forceLoading = false) => {
        try {
            // Set loading to true if forced or if no cache exists
            if (forceLoading || !(localStorage.getItem('myGroups') || localStorage.getItem('publicGroups'))) {
                setLoading(true);
            }
            setError(null);

            const { data: { user } } = await supabase.auth.getUser();

            // Always fetch public groups
            const pubGroups = await getPublicGroups();
            setPublicGroups(pubGroups);
            localStorage.setItem('publicGroups', JSON.stringify(pubGroups));

            // Fetch user's groups if logged in
            if (user) {
                const userGroups = await getMyGroups(user.id);
                setMyGroups(userGroups);
                localStorage.setItem('myGroups', JSON.stringify(userGroups));
            } else {
                setMyGroups([]);
                localStorage.removeItem('myGroups');
            }
        } catch (err) {
            console.error('Error fetching groups:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchGroups();

        const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange((event) => {
            // Only force loading UI for relevant auth events (sign in/out)
            const shouldForce = ['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED'].includes(event);
            fetchGroups(shouldForce);
        });

        // Realtime Subscription for group updates
        const channel = supabase
            .channel('global-groups-updates')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'study_groups' },
                () => {
                    fetchGroups();
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'group_members' },
                () => {
                    fetchGroups();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
            authSub.unsubscribe();
        };
    }, [fetchGroups]);

    const createGroup = useCallback(async (groupData) => {
        try {
            const group = await createGroupService(groupData);
            await fetchGroups(); // Refresh lists
            return { success: true, data: group };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [fetchGroups]);

    const joinGroup = useCallback(async (groupId) => {
        try {
            await joinGroupService(groupId);
            await fetchGroups();
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [fetchGroups]);

    const joinByCode = useCallback(async (code) => {
        try {
            const data = await joinGroupByCodeService(code);
            await fetchGroups();
            return { success: true, pending: data.status === 'pending' };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [fetchGroups]);

    const leaveGroup = useCallback(async (groupId) => {
        try {
            await leaveGroupService(groupId);
            await fetchGroups();
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [fetchGroups]);

    const dissolveGroup = useCallback(async (groupId) => {
        try {
            await dissolveGroupService(groupId);
            await fetchGroups();
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }, [fetchGroups]);

    return {
        myGroups,
        publicGroups,
        loading,
        error,
        createGroup,
        joinGroup,
        joinByCode,
        leaveGroup,
        dissolveGroup,
        refresh: fetchGroups,
    };
}
