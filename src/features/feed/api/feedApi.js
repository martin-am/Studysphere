import { supabase } from '../../../supabaseClient';

let eventsFeedPostIdColumnCache = null; // boolean

const parseEventPostText = (text = '') => {
    const titleMatch = text.match(/EVENT:\s*(.+)/i);
    const startMatch = text.match(/Start:\s*(\d{4}-\d{2}-\d{2})\s+at\s+(\d{1,2}:\d{2})/i);
    const endMatch = text.match(/End:\s*(.+)/i);
    const locationMatch = text.match(/Location:\s*(.+)/i);

    const startTime = startMatch ? new Date(`${startMatch[1]}T${startMatch[2]}`) : null;
    const endTime = endMatch && endMatch[1] && endMatch[1].trim().toUpperCase() !== 'TBD' && startMatch
        ? new Date(`${startMatch[1]}T${endMatch[1].trim()}`)
        : null;

    const description = text
        .replace(/EVENT:\s*.+/i, '')
        .replace(/Start:\s*.+/i, '')
        .replace(/End:\s*.+/i, '')
        .replace(/Location:\s*.+/i, '')
        .trim();

    return {
        title: titleMatch?.[1]?.trim() || 'Untitled Event',
        description: description || null,
        startTime: startTime && !Number.isNaN(startTime.getTime()) ? startTime.toISOString() : null,
        endTime: endTime && !Number.isNaN(endTime.getTime()) ? endTime.toISOString() : null,
        location: locationMatch?.[1]?.trim() || null,
    };
};

const hasEventsFeedPostIdColumn = async () => {
    if (eventsFeedPostIdColumnCache !== null) return eventsFeedPostIdColumnCache;
    const { error } = await supabase.from('events').select('feed_post_id').limit(1);
    if (error && /feed_post_id/i.test(error.message || '')) {
        eventsFeedPostIdColumnCache = false;
    } else {
        eventsFeedPostIdColumnCache = true;
    }
    return eventsFeedPostIdColumnCache;
};

const ensureEventIdForPost = async (postId) => {
    const { data: postRow, error: postError } = await supabase
        .from('feed_posts')
        .select('id, text, user_id, created_at')
        .eq('id', postId)
        .maybeSingle();
    if (postError || !postRow) {
        throw new Error('Feed post not found while resolving event link.');
    }

    const hasFeedPostId = await hasEventsFeedPostIdColumn();
    if (hasFeedPostId) {
        const { data: existingByPost, error: existingByPostError } = await supabase
            .from('events')
            .select('event_id')
            .eq('feed_post_id', postId)
            .maybeSingle();
        if (!existingByPostError && existingByPost?.event_id) return existingByPost.event_id;
        if (existingByPostError && existingByPostError.code !== 'PGRST116' && !/feed_post_id/i.test(existingByPostError.message || '')) {
            throw existingByPostError;
        }
    }

    const parsed = parseEventPostText(postRow.text || '');
    const fallbackStartTime = parsed.startTime || new Date(postRow.created_at || Date.now()).toISOString();
    const { data: existingByFields, error: existingByFieldsError } = await supabase
        .from('events')
        .select('event_id')
        .eq('created_by', postRow.user_id || null)
        .eq('title', parsed.title)
        .eq('start_time', fallbackStartTime)
        .maybeSingle();

    if (!existingByFieldsError && existingByFields?.event_id) return existingByFields.event_id;
    if (existingByFieldsError && existingByFieldsError.code !== 'PGRST116') {
        // Continue to insert attempt; this query can fail when there are strict policies.
        console.warn('events lookup by fields failed, attempting insert:', existingByFieldsError.message);
    }

    const payload = {
        title: parsed.title,
        description: parsed.description,
        start_time: fallbackStartTime,
        end_time: parsed.endTime || fallbackStartTime,
        event_type: 'study',
        is_cancelled: false,
        created_by: postRow.user_id || null,
    };
    if (hasFeedPostId) {
        payload.feed_post_id = postRow.id;
    }

    const { data: inserted, error: insertError } = await supabase
        .from('events')
        .insert([payload])
        .select('event_id')
        .maybeSingle();

    if (insertError) {
        // If feed_post_id doesn't actually exist, retry once without it.
        if (/feed_post_id/i.test(insertError.message || '')) {
            eventsFeedPostIdColumnCache = false;
            const retryPayload = { ...payload };
            delete retryPayload.feed_post_id;
            const { data: retried, error: retryError } = await supabase
                .from('events')
                .insert([retryPayload])
                .select('event_id')
                .maybeSingle();
            if (retryError) {
                throw new Error(`Failed creating linked event row: ${retryError.message}`);
            }
            return retried?.event_id || null;
        }
        throw new Error(`Failed creating linked event row: ${insertError.message}`);
    }
    return inserted?.event_id || null;
};

const resolveActorForAttendance = async (userId, clientId) => {
    if (userId) return { userId, clientId: null };
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.id) return { userId: user.id, clientId: null };
    } catch (_err) {
        // no-op, fallback to client id
    }
    return { userId: null, clientId: clientId || null };
};

export const feedApi = {
    // Feed Posts
    // (Assuming there was a fetchPosts somewhere else, we can add it later if needed)

    // Votes
    getUserVote: async (postId, clientId) => {
        if (!clientId) return null;

        const { data, error } = await supabase
            .from('post_votes')
            .select('vote_type, id, client_id')
            .eq('post_id', postId)
            .eq('client_id', clientId)
            .maybeSingle();

        if (error && error.code !== 'PGRST116') {
            throw error;
        }
        return data;
    },

    submitVote: async ({ postId, clientId, voteType, existingVoteRecord }) => {
        if (!clientId) throw new Error('Unable to vote: user ID not found');

        if (existingVoteRecord) {
            if (voteType === null) {
                const { error } = await supabase.from('post_votes').delete().eq('id', existingVoteRecord.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('post_votes').update({ vote_type: voteType }).eq('id', existingVoteRecord.id);
                if (error) throw error;
            }
        } else if (voteType !== null) {
            // Insert
            const { error } = await supabase.from('post_votes').insert([
                { post_id: postId, vote_type: voteType, client_id: clientId },
            ]);

            if (error) throw error;
        }
    },

    // Post Comments
    getComments: async (postId) => {
        const { data, error } = await supabase
            .from('post_comments')
            .select(`
                *,
                users (
                    display_name
                )
            `)
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (error) throw error;
        return data || [];
    },

    addComment: async ({ postId, userId, userEmail, text, isAnonymous }) => {
        const { data, error } = await supabase
            .from('post_comments')
            .insert([
                {
                    post_id: postId,
                    user_id: userId,
                    user_email: userEmail,
                    text,
                    is_anonymous: isAnonymous,
                },
            ])
            .select();

        if (error) throw error;
        return data;
    },

    // Reports
    reportPost: async ({ postId, reporterId, reason, description }) => {
        if (!reporterId) {
            throw new Error('Sign in required to report posts.');
        }
        const { error } = await supabase
            .from('post_reports')
            .insert([
                {
                    post_id: postId,
                    reporter_id: reporterId,
                    reason,
                    description,
                },
            ]);

        if (error) {
            throw new Error(error.message || 'Could not submit report.');
        }
    },

    updatePost: async ({ postId, clientId, userId, text, post_type, spot_id, room_id, images, is_anonymous }) => {
        const updateWithOwner = async (ownerColumn, ownerValue, includeUpdatedAt, payloadOverride) => {
            const basePayload = includeUpdatedAt
                ? { text, updated_at: new Date().toISOString() }
                : { text };
            
            const fullPayload = { ...basePayload, ...payloadOverride };
            
            return supabase
                .from('feed_posts')
                .update(fullPayload)
                .eq('id', postId)
                .eq(ownerColumn, ownerValue)
                .select()
                .maybeSingle();
        };

        const tryOwnerUpdate = async (ownerColumn, ownerValue) => {
            const extraFields = {};
            if (post_type) extraFields.post_type = post_type;
            if (spot_id !== undefined) extraFields.spot_id = spot_id;
            if (room_id !== undefined) extraFields.room_id = room_id;
            if (is_anonymous !== undefined) extraFields.is_anonymous = is_anonymous;
            if (images) extraFields.images = images;

            let { data, error } = await updateWithOwner(ownerColumn, ownerValue, true, extraFields);
            
            if (error) {
                // Fallback for missing updated_at
                if (/updated_at/i.test(error.message || '')) {
                    const fallback = await updateWithOwner(ownerColumn, ownerValue, false, extraFields);
                    data = fallback.data;
                    error = fallback.error;
                }
                
                // Fallback for missing images column
                if (error && /images/i.test(error.message || '')) {
                    const fallbackFields = { ...extraFields };
                    delete fallbackFields.images;
                    const combinedText = text + (images?.length > 0 ? `\n\n[Images: ${images.join(', ')}]` : '');
                    
                    const lastTry = await supabase
                        .from('feed_posts')
                        .update({ ...fallbackFields, text: combinedText })
                        .eq('id', postId)
                        .eq(ownerColumn, ownerValue)
                        .select()
                        .maybeSingle();
                    
                    data = lastTry.data;
                    error = lastTry.error;
                }
            }
            
            if (error) throw error;
            return data || null;
        };

        let updated = null;

        if (userId) {
            updated = await tryOwnerUpdate('user_id', userId);
        }
        if (!updated && clientId) {
            updated = await tryOwnerUpdate('client_id', clientId);
        }

        if (!updated) {
            throw new Error('Post update failed: no matching owned row found.');
        }
        return updated;
    },

    deletePost: async ({ postId, clientId, userId }) => {
        const deleteWithOwner = async (ownerColumn, ownerValue) => {
            const { data, error } = await supabase
                .from('feed_posts')
                .delete()
                .eq('id', postId)
                .eq(ownerColumn, ownerValue)
                .select('id')
                .maybeSingle();
            if (error) throw error;
            return data || null;
        };

        let deleted = null;
        if (userId) {
            deleted = await deleteWithOwner('user_id', userId);
        }
        if (!deleted && clientId) {
            deleted = await deleteWithOwner('client_id', clientId);
        }

        if (!deleted) {
            throw new Error('Post delete failed: no matching owned row found.');
        }
    },

    getPostEventAttendanceCount: async (postId) => {
        if (!postId) return 0;
        const eventId = await ensureEventIdForPost(postId);
        if (!eventId) return 0;
        const { count, error } = await supabase
            .from('event_attendees')
            .select('*', { count: 'exact', head: true })
            .eq('event_id', eventId)
            .eq('status', 'attending');

        if (error) throw error;
        return count || 0;
    },

    getPostEventAttendanceStatus: async ({ postId, userId, clientId }) => {
        if (!postId) return null;
        if (!userId && !clientId) return null;

        const actor = await resolveActorForAttendance(userId, clientId);
        const eventId = await ensureEventIdForPost(postId);
        if (!eventId) return null;
        let query = supabase
            .from('event_attendees')
            .select('id, status, user_id, client_id')
            .eq('event_id', eventId)
            .eq('status', 'attending');

        if (actor.userId) {
            query = query.eq('user_id', actor.userId);
        } else {
            query = query.eq('client_id', actor.clientId);
        }

        const { data, error } = await query.maybeSingle();
        if (error && error.code !== 'PGRST116') throw error;
        if (data) return data;

        // Legacy fallback: if we now resolve to user_id, older rows may still be keyed by client_id.
        if (actor.userId && clientId) {
            const legacyQuery = supabase
                .from('event_attendees')
                .select('id, status, user_id, client_id')
                .eq('event_id', eventId)
                .eq('status', 'attending')
                .eq('client_id', clientId);
            const { data: legacyData, error: legacyError } = await legacyQuery.maybeSingle();
            if (legacyError && legacyError.code !== 'PGRST116') throw legacyError;
            return legacyData || null;
        }

        return null;
    },

    setPostEventAttendance: async ({ postId, userId, clientId, attending }) => {
        if (!postId) throw new Error('Missing post ID');
        if (!userId && !clientId) throw new Error('Missing attendee ID');

        const actor = await resolveActorForAttendance(userId, clientId);
        const eventId = await ensureEventIdForPost(postId);
        if (!eventId) throw new Error('Could not link this feed event to an events row.');
        let existingQuery = supabase
            .from('event_attendees')
            .select('id, status')
            .eq('event_id', eventId);

        if (actor.userId) {
            existingQuery = existingQuery.eq('user_id', actor.userId);
        } else {
            existingQuery = existingQuery.eq('client_id', actor.clientId);
        }

        let { data: existing, error: existingError } = await existingQuery.maybeSingle();
        if (existingError && existingError.code !== 'PGRST116') throw existingError;

        // Legacy lookup (old rows saved with client_id while now authed)
        if (!existing && actor.userId && clientId) {
            let legacyQuery = supabase
                .from('event_attendees')
                .select('id, status')
                .eq('event_id', eventId)
                .eq('client_id', clientId);
            const { data: legacyExisting, error: legacyError } = await legacyQuery.maybeSingle();
            if (legacyError && legacyError.code !== 'PGRST116') throw legacyError;
            if (legacyExisting) {
                existing = legacyExisting;
                const { error: migrateError } = await supabase
                    .from('event_attendees')
                    .update({ user_id: actor.userId, client_id: null, updated_at: new Date().toISOString() })
                    .eq('id', legacyExisting.id);
                if (migrateError) {
                    console.warn('Failed migrating legacy attendance row:', migrateError.message);
                }
            }
        }

        if (attending) {
            if (existing) {
                const { error } = await supabase
                    .from('event_attendees')
                    .update({ status: 'attending', updated_at: new Date().toISOString() })
                    .eq('id', existing.id);
                if (error) throw error;
            } else {
                const payload = {
                    event_id: eventId,
                    status: 'attending',
                    user_id: actor.userId || null,
                    client_id: actor.userId ? null : actor.clientId,
                };
                const { error } = await supabase.from('event_attendees').insert([payload]);
                if (error) throw error;
            }
            return;
        }

        if (!existing) return;
        const { error } = await supabase.from('event_attendees').delete().eq('id', existing.id);
        if (error) throw error;
    },
};
