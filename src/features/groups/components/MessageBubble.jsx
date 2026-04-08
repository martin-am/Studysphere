// src/components/MessageBubble.jsx
import { File, Image, FileText, FileSpreadsheet, Presentation } from 'lucide-react';

export default function MessageBubble({ message, isOwn }) {
    const time = new Date(message.created_at).toLocaleTimeString('en-US', {
        hour: 'numeric', minute: '2-digit',
    });

    const isFile = message.message_type === 'file';
    const isSystem = message.message_type === 'system';
    const fileData = message.metadata || {};

    const formatFileSize = (bytes) => {
        if (!bytes) return '';
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const getFileIcon = (type) => {
        const size = 20;
        if (!type) return <File size={size} />;
        if (type.startsWith('image/')) return <Image size={size} />;
        if (type.includes('pdf')) return <FileText size={size} color="#ef4444" />;
        if (type.includes('word') || type.includes('document')) return <FileText size={size} color="#3b82f6" />;
        if (type.includes('sheet') || type.includes('excel')) return <FileSpreadsheet size={size} color="#22c55e" />;
        if (type.includes('presentation') || type.includes('powerpoint')) return <Presentation size={size} color="#f97316" />;
        return <File size={size} />;
    };

    if (isSystem) {
        return (
            <div className="message-bubble system">
                {message.content}
            </div>
        );
    }

    const renderTextWithLinks = (text) => {
        if (!text) return null;
        
        const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/g;
        const parts = text.split(urlRegex);
        
        return parts.map((part, index) => {
            if (part.match(urlRegex)) {
                const href = part.startsWith('http') ? part : `https://${part}`;
                return (
                    <a 
                        key={index} 
                        href={href} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        style={{ textDecoration: 'underline', fontWeight: 600 }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {part}
                    </a>
                );
            }
            return <span key={index} style={{ whiteSpace: 'pre-wrap' }}>{part}</span>;
        });
    };

    return (
        <div className={`message-bubble ${isOwn ? 'own' : 'other'}`}>
            {!isOwn && (
                <div className="message-sender">
                    {message.sender_name || 'Member'}
                </div>
            )}

            {/* Text content */}
            {message.content && !isFile && (
                <div>{renderTextWithLinks(message.content)}</div>
            )}

            {/* File preview */}
            {isFile && fileData.file_url && (
                <>
                    {message.content && <div style={{ marginBottom: '6px' }}>{renderTextWithLinks(message.content)}</div>}
                    
                    {fileData.file_type?.startsWith('image/') ? (
                        <div 
                            className="message-image-thumb-container"
                            onClick={() => message.onImageClick?.(fileData.file_url, fileData.file_name)}
                        >
                            <img 
                                src={fileData.file_url} 
                                alt={fileData.file_name} 
                                className="message-image-thumb"
                            />
                        </div>
                    ) : (
                        <a
                            href={fileData.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="message-file-preview"
                        >
                            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '24px', height: '24px' }}>{getFileIcon(fileData.file_type)}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{
                                    fontSize: '12px', fontWeight: '600',
                                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                                }}>
                                    {fileData.file_name || 'File'}
                                </div>
                                {fileData.file_size && (
                                    <div style={{ fontSize: '10px', opacity: 0.7 }}>
                                        {formatFileSize(fileData.file_size)}
                                    </div>
                                )}
                            </div>
                            <span style={{ fontSize: '14px' }}>↓</span>
                        </a>
                    )}
                </>
            )}

            <div className="message-time">{time}</div>
        </div>
    );
}
