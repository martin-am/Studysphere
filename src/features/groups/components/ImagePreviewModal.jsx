// src/features/groups/components/ImagePreviewModal.jsx
import { X, Download } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function ImagePreviewModal({ isOpen, imageUrl, fileName, onClose }) {
  if (!isOpen || !imageUrl) return null;

  const handleDownload = async (e) => {
    e.stopPropagation();
    const downloadName = fileName || 'studysphere-image';

    try {
      // Fetch as blob to bypass cross-origin download restrictions
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = downloadName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (err) {
      console.error('Download failed, opening in new tab:', err);
      window.open(imageUrl, '_blank');
    }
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
