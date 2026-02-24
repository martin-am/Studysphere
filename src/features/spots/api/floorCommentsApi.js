import { supabase } from '../../../supabaseClient';

export const floorCommentsApi = {
    getComments: async (floorId) => {
        const { data, error } = await supabase
            .from('floor_comments')
            .select('*')
            .eq('floor_id', floorId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    },

    addComment: async ({ floorId, text, userId }) => {
        const { error } = await supabase
            .from('floor_comments')
            .insert({
                floor_id: floorId,
                text,
                user_id: userId,
            });

        if (error) throw error;
    }
};
