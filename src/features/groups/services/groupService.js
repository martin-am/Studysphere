// src/services/groupService.js
import { supabase } from '../../../supabaseClient';

/**
 * Fetch all public, active study groups with member counts
 */
export async function getPublicGroups() {
    const { data, error } = await supabase
        .from('study_groups')
        .select(`
      *,
      group_members(count)
    `)
        .eq('access_type', 'public')
        .eq('status', 'active')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching public groups:', error);
        throw error;
    }

    return data.map(group => ({
        ...group,
        member_count: group.group_members?.[0]?.count || 0,
    }));
}

/**
 * Fetch groups the current user belongs to
 */
export async function getMyGroups(userId) {
    const { data, error } = await supabase
        .from('group_members')
        .select(`
      role,
      status,
      joined_at,
      study_groups (
        *,
        group_members(count)
      )
    `)
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('joined_at', { ascending: false });

    if (error) {
        console.error('Error fetching my groups:', error);
        throw error;
    }

    // Filter out groups that have been dissolved or archived
    return data
        .filter(membership => membership.study_groups?.status === 'active')
        .map(membership => ({
            ...membership.study_groups,
            my_role: membership.role,
            member_count: membership.study_groups?.group_members?.[0]?.count || 0,
        }));
}

/**
 * Fetch a single group by ID with member details
 */
export async function getGroupById(groupId) {
    const { data, error } = await supabase
        .from('study_groups')
        .select('*')
        .eq('id', groupId)
        .single();

    if (error) {
        console.error('Error fetching group:', error);
        throw error;
    }

    return data;
}

/**
 * Create a new study group and add the creator as a member
 */
export async function createGroup({ name, subject, topic, description, session_time, max_members, access_type, spot_id }) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Must be logged in to create a group');

    // Insert the group
    const { data: group, error: groupError } = await supabase
        .from('study_groups')
        .insert({
            created_by: user.id,
            name,
            subject,
            topic: topic || null,
            description: description || null,
            session_time: session_time || null,
            max_members: max_members || 20,
            access_type: access_type || 'public',
            spot_id: spot_id || null,
        })
        .select()
        .single();

    if (groupError) {
        console.error('Error creating group:', groupError);
        throw groupError;
    }

    // Add creator as a member with the 'creator' role
    const { error: memberError } = await supabase
        .from('group_members')
        .insert({
            group_id: group.id,
            user_id: user.id,
            role: 'creator',
        });

    if (memberError) {
        console.error('Error adding creator as member:', memberError);
        throw memberError;
    }

    return group;
}

/**
 * Join a group by group ID
 */
export async function joinGroup(groupId, status = 'active') {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Must be logged in to join a group');

    // Check if group is full
    const { data: group, error: groupError } = await supabase
        .from('study_groups')
        .select('max_members, group_members(count)')
        .eq('id', groupId)
        .single();

    if (groupError) throw groupError;

    const currentCount = group.group_members?.[0]?.count || 0;
    if (currentCount >= group.max_members) {
        throw new Error('Group is full');
    }

    const { data, error } = await supabase
        .from('group_members')
        .insert({ group_id: groupId, user_id: user.id, status })
        .select()
        .single();

    if (error) {
        if (error.code === '23505') {
            throw new Error('You are already a member of this group');
        }
        console.error('Error joining group:', error);
        throw error;
    }

    return data;
}

/**
 * Join a group by invite code
 */
export async function joinGroupByCode(code) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Must be logged in to join a group');

    const { data, error } = await supabase.rpc('join_group_by_code', { p_code: code });

    if (error) {
        throw new Error(error.message || 'Error joining group');
    }

    return data;
}

/**
 * Leave a group (delete own membership)
 */
export async function leaveGroup(groupId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Must be logged in');

    const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', user.id);

    if (error) {
        console.error('Error leaving group:', error);
        throw error;
    }

    return { success: true };
}

/**
 * Dissolve a group (creator only — sets status to 'dissolved')
 */
export async function dissolveGroup(groupId) {
    const { data, error } = await supabase
        .from('study_groups')
        .update({ status: 'dissolved' })
        .eq('id', groupId)
        .select()
        .single();

    if (error) {
        console.error('Error dissolving group:', error);
        throw error;
    }

    return data;
}

/**
 * Update group settings (creator only)
 */
export async function updateGroup(groupId, updates) {
    const { data, error } = await supabase
        .from('study_groups')
        .update(updates)
        .eq('id', groupId)
        .select()
        .single();

    if (error) {
        console.error('Error updating group:', error);
        throw error;
    }

    return data;
}

/**
 * Remove a member from a group (creator only)
 */
export async function removeMember(groupId, userId) {
    const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', userId);

    if (error) {
        console.error('Error removing member:', error);
        throw error;
    }

    return { success: true };
}

/**
 * Mute a member (creator only)
 */
export async function muteMember(groupId, userId) {
    const { error } = await supabase
        .from('group_members')
        .update({ status: 'muted' })
        .eq('group_id', groupId)
        .eq('user_id', userId);

    if (error) {
        console.error('Error muting member:', error);
        throw error;
    }

    return { success: true };
}

/**
 * Fetch pending requests for a group
 */
export async function getPendingRequests(groupId) {
    const { data, error } = await supabase
        .from('group_members')
        .select('*')
        .eq('group_id', groupId)
        .eq('status', 'pending');

    if (error) {
        console.error('Error fetching pending requests:', error);
        throw error;
    }
    return data || [];
}

/**
 * Approve a pending request
 */
export async function approveRequest(groupId, userId) {
    const { error } = await supabase
        .from('group_members')
        .update({ status: 'active' })
        .eq('group_id', groupId)
        .eq('user_id', userId);
    if (error) {
        console.error('Error approving request:', error);
        throw error;
    }
    return { success: true };
}

/**
 * Reject a pending request
 */
export async function rejectRequest(groupId, userId) {
    const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', userId)
        .eq('status', 'pending');
    if (error) {
        console.error('Error rejecting request:', error);
        throw error;
    }
    return { success: true };
}

/**
 * Promote a member to admin
 */
export async function promoteToAdmin(groupId, userId) {
    const { error } = await supabase
        .from('group_members')
        .update({ role: 'admin' })
        .eq('group_id', groupId)
        .eq('user_id', userId);
    if (error) {
        console.error('Error promoting to admin:', error);
        throw error;
    }
    return { success: true };
}

/**
 * Demote an admin to member
 */
export async function demoteToMember(groupId, userId) {
    const { error } = await supabase
        .from('group_members')
        .update({ role: 'member' })
        .eq('group_id', groupId)
        .eq('user_id', userId);
    if (error) {
        console.error('Error demoting to member:', error);
        throw error;
    }
    return { success: true };
}
