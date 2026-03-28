import { supabase } from '../../../supabaseClient';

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

        if (error) throw error;
    },

    updatePost: async ({ postId, clientId, userId, text }) => {
        let query = supabase
            .from('feed_posts')
            .update({ text, updated_at: new Date().toISOString() })
            .eq('id', postId);

        if (userId) {
            query = query.eq('user_id', userId);
        } else {
            query = query.eq('client_id', clientId);
        }

        const { data, error } = await query.select().maybeSingle();
        if (error) throw error;
        return data;
    },

    deletePost: async ({ postId, clientId, userId }) => {
        let query = supabase.from('feed_posts').delete().eq('id', postId);

        if (userId) {
            query = query.eq('user_id', userId);
        } else {
            query = query.eq('client_id', clientId);
        }

        const { error } = await query;
        if (error) throw error;
    },
};
