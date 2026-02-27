// src/components/FileSharePanel.jsx
import { useState, useEffect } from 'react';
import { getGroupFiles } from '../../../features/groups/services/groupMessageService';

export default function FileSharePanel({ groupId }) {
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!groupId) return;

        const fetchFiles = async () => {
            try {
                const data = await getGroupFiles(groupId);
                setFiles(data);
            } catch (err) {
                console.error('Error loading files:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchFiles();
    }, [groupId]);

    const formatSize = (bytes) => {
        if (!bytes) return '';
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const getFileIcon = (type) => {
        if (!type) return '📄';
        if (type.startsWith('image/')) return '🖼️';
        if (type.includes('pdf')) return '📕';
        if (type.includes('word') || type.includes('document')) return '📝';
        if (type.includes('sheet') || type.includes('excel')) return '📊';
        return '📄';
    };

    if (loading) {
        return <div className="file-panel-empty">Loading files…</div>;
    }

    if (files.length === 0) {
        return (
            <div className="file-panel-empty">
                <div style={{ fontSize: '28px', marginBottom: '8px' }}>📁</div>
                No files shared yet.
            </div>
        );
    }

    return (
        <div className="file-panel">
            {files.map(file => (
                <a
                    key={file.id}
                    href={file.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="file-item"
                >
                    <div className="file-icon">
                        {getFileIcon(file.file_type)}
                    </div>
                    <div className="file-info">
                        <div className="file-name">{file.file_name}</div>
                        <div className="file-meta">
                            {formatSize(file.file_size_bytes)}
                            {' · '}
                            {new Date(file.uploaded_at).toLocaleDateString('en-US', {
                                month: 'short', day: 'numeric',
                            })}
                        </div>
                    </div>
                </a>
            ))}
        </div>
    );
}
