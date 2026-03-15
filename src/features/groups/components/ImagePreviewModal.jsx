// src/features/groups/components/ImagePreviewModal.jsx
import { X, Download } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function ImagePreviewModal({ isOpen, imageUrl, fileName, onClose }) {
  if (!isOpen || !imageUrl) return null;

  const handleDownload = (e) => {
    e.stopPropagation();
    // Use the URL and filename to trigger a download
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = fileName || 'download';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return createPortal(
    <div className="image-preview-overlay" onClick={onClose}>
      <div className="image-preview-container" onClick={(e) => e.stopPropagation()}>
        <button className="image-preview-close" onClick={onClose} title="Close">
          <X size={24} />
        </button>
        
        <div className="image-preview-content">
          <img src={imageUrl} alt={fileName || 'Preview'} className="image-preview-img" />
        </div>

        <div className="image-preview-footer">
          <span className="image-preview-filename">{fileName}</span>
          <button className="image-preview-download" onClick={handleDownload} title="Download">
            <Download size={20} />
            <span>Download</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
