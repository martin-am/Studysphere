// src/components/ChatWindow.jsx
import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Paperclip, Send, X } from 'lucide-react';
import MessageBubble from './MessageBubble';
import ImagePreviewModal from './ImagePreviewModal';
import { convertHeicIfNeeded } from '../../../utils/imageUtils';

export default function ChatWindow({ messages, loading, hasMore, sendMessage, sendFile, loadMore, currentUserId }) {
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const [previewImage, setPreviewImage] = useState(null); // { url, name }
    const [pendingFile, setPendingFile] = useState(null);
    const [pendingPreview, setPendingPreview] = useState(null);
    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const messagesContainerRef = useRef(null);
    const prevMessageCountRef = useRef(0);

    // Auto-scroll to bottom on new messages
    useEffect(() => {
        if (messages.length > prevMessageCountRef.current) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
        prevMessageCountRef.current = messages.length;
    }, [messages.length]);

    const handleRemovePendingFile = () => {
        setPendingFile(null);
        if (pendingPreview) {
            URL.revokeObjectURL(pendingPreview);
            setPendingPreview(null);
        }
    };

    const handleSend = async () => {
        if ((!text.trim() && !pendingFile) || sending) return;

        setSending(true);
        let fileSuccess = true;

        if (pendingFile) {
            const result = await sendFile(pendingFile);
            if (!result.success) {
                alert(result.error || 'Failed to upload file');
                fileSuccess = false;
            } else {
                handleRemovePendingFile();
            }
        }

        if (text.trim() && fileSuccess) {
            const content = text.trim();
            setText('');
            await sendMessage(content);
        }

        setSending(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleFileSelect = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const processedFile = await convertHeicIfNeeded(file);
        
        setPendingFile(processedFile);
        if (processedFile.type.startsWith('image/')) {
            setPendingPreview(URL.createObjectURL(processedFile));
        } else {
            setPendingPreview(null);
        }

        // Reset file input
        e.target.value = '';
    };

    return (
        <div className="chat-window">
            {/* Messages area */}
            <div className="chat-messages" ref={messagesContainerRef}>
                {/* Load more button */}
                {hasMore && (
                    <div className="chat-load-more">
                        <button className="chat-load-more-btn" onClick={loadMore}>
                            Load older messages
                        </button>
                    </div>
                )}

                {loading && messages.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                        Loading messages…
                    </div>
                ) : messages.length === 0 ? (
                    <div style={{ 
                        display: 'flex', 
                        flexDirection: 'column', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        padding: '60px 20px', 
                        color: 'var(--text-secondary)', 
                        textAlign: 'center'
                    }}>
                        <MessageSquare size={48} style={{ marginBottom: '16px', opacity: 0.4 }} />
                        <p style={{ margin: 0, fontSize: '0.95rem', fontWeight: 500 }}>
                            No messages yet. Start the conversation!
                        </p>
                    </div>
                ) : (
                    messages.map((msg) => (
                        <MessageBubble
                            key={msg.id}
                            message={{
                                ...msg,
                                onImageClick: (url, name) => setPreviewImage({ url, name })
                            }}
                            isOwn={msg.sender_id === currentUserId}
                        />
                    ))
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input bar wrapper */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
                {pendingFile && (
                    <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-light)' }}>
                        {pendingPreview ? (
                            <img src={pendingPreview} alt="Preview" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                        ) : (
                            <div style={{ width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-tertiary)', borderRadius: '4px' }}>
                                <Paperclip size={20} />
                            </div>
                        )}
                        <div style={{ flex: 1, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>
                            {pendingFile.name}
                        </div>
                        <button onClick={handleRemovePendingFile} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex', color: 'var(--text-secondary)' }} title="Remove file">
                            <X size={16} />
                        </button>
                    </div>
                )}
                {/* Input bar */}
                <div className="chat-input-bar">
                <input
                    type="file"
                    ref={fileInputRef}
                    style={{ display: 'none' }}
                    onChange={handleFileSelect}
                />
                <button
                    className="chat-file-btn"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={sending}
                    title="Share a file"
                >
                    <Paperclip size={18} />
                </button>
                <input
                    className="chat-text-input"
                    placeholder="Type a message…"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={sending}
                />
                <button
                    className="chat-send-btn"
                    onClick={handleSend}
                    disabled={(!text.trim() && !pendingFile) || sending}
                    title="Send message"
                >
                    <Send size={16} />
                </button>
            </div>
            </div>

            <ImagePreviewModal 
                isOpen={!!previewImage}
                imageUrl={previewImage?.url}
                fileName={previewImage?.name}
                onClose={() => setPreviewImage(null)}
            />
        </div>
    );
}