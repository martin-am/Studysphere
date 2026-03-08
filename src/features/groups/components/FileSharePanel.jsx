// src/components/FileSharePanel.jsx
import { useState, useEffect } from 'react';
import { getGroupFiles } from '../../../features/groups/services/groupMessageService';
import { File, Image, FileText, FileSpreadsheet, FolderOpen } from 'lucide-react';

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
        const size = 20;
        if (!type) return <File size={size} />;
        if (type.startsWith('image/')) return <Image size={size} />;
        if (type.includes('pdf')) return <FileText size={size} color="#ef4444" />;
        if (type.includes('word') || type.includes('document')) return <FileText size={size} color="#3b82f6" />;
        if (type.includes('sheet') || type.includes('excel')) return <FileSpreadsheet size={size} color="#22c55e" />;
        return <File size={size} />;
    };

    if (loading) {
        return <div className="file-panel-empty">Loading files…</div>;
    }

    if (files.length === 0) {
        return (
            <div className="file-panel-empty">
                <div style={{ marginBottom: '8px', display: 'flex', justifyContent: 'center' }}><FolderOpen size={32} color="#94a3b8" /></div>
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
