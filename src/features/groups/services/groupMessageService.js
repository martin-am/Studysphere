// src/services/groupMessageService.js
import { supabase } from '../../../supabaseClient';

const MESSAGES_PER_PAGE = 50;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB


/**
 * Fetch paginated messages for a group
 * @param {string} groupId - Group UUID
 * @param {number} page - Page number (0-indexed)
 * @returns {Promise<Array>} messages sorted oldest → newest
 */
export async function getMessages(groupId, page = 0) {
    const from = page * MESSAGES_PER_PAGE;
    const to = from + MESSAGES_PER_PAGE - 1;

    const { data, error } = await supabase
        .from('group_messages')
        .select('*')
        .eq('group_id', groupId)
        .order('created_at', { ascending: false })
        .range(from, to);

    if (error) {
        console.error('Error fetching messages:', error);
        throw error;
    }

    // Reverse so oldest is first (chat order)
    return (data || []).reverse();
}

/**
 * Send a text message
 */
export async function sendMessage(groupId, content, replyTo = null) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Must be logged in to send messages');

    if (!content || !content.trim()) {
        throw new Error('Message cannot be empty');
    }

    const { data, error } = await supabase
        .from('group_messages')
        .insert({
            group_id: groupId,
            sender_id: user.id,
            content: content.trim(),
            reply_to: replyTo || null,
            message_type: 'text',
        })
        .select()
        .single();

    if (error) {
        console.error('Error sending message:', error);
        throw error;
    }

    return data;
}

/**
 * Upload a file and send a file message
 */
export async function sendFileMessage(groupId, file) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Must be logged in to upload files');

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
        throw new Error(`File size exceeds the ${MAX_FILE_SIZE / (1024 * 1024)} MB limit.`);
    }

    const fileId = crypto.randomUUID();
    const filePath = `${groupId}/${fileId}_${file.name}`;

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
        .from('group-files')
        .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false,
        });

    if (uploadError) {
        console.error('Error uploading file:', uploadError);
        throw uploadError;
    }

    // Get public URL
    const { data: urlData } = supabase.storage
        .from('group-files')
        .getPublicUrl(filePath);

    const fileUrl = urlData.publicUrl;

    // Record in group_files
    const { error: fileRecordError } = await supabase
        .from('group_files')
        .insert({
            group_id: groupId,
            uploaded_by: user.id,
            file_name: file.name,
            file_url: fileUrl,
            file_type: file.type,
            file_size_bytes: file.size,
        });

    if (fileRecordError) {
        console.error('Error recording file:', fileRecordError);
        // File was uploaded but record failed — not critical, continue
    }

    // Send a file message in the chat
    const { data: message, error: msgError } = await supabase
        .from('group_messages')
        .insert({
            group_id: groupId,
            sender_id: user.id,
            content: `📎 ${file.name}`,
            message_type: 'file',
            metadata: {
                file_url: fileUrl,
                file_name: file.name,
                file_type: file.type,
                file_size: file.size,
            },
        })
        .select()
        .single();

    if (msgError) {
        console.error('Error sending file message:', msgError);
        throw msgError;
    }

    return message;
}

/**
 * Fetch all files shared in a group
 */
export async function getGroupFiles(groupId) {
    const { data, error } = await supabase
        .from('group_files')
        .select('*')
        .eq('group_id', groupId)
        .order('uploaded_at', { ascending: false });

    if (error) {
        console.error('Error fetching group files:', error);
        throw error;
    }

    return data || [];
}
