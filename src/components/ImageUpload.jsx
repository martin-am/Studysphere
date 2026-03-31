import { useState, useRef, useCallback } from 'react';
import { AlertTriangle, Paperclip } from 'lucide-react';
import {
    validateImages,
    createPreviewUrl,
    revokePreviewUrl,
    formatFileSize,
    MAX_IMAGES,
    convertHeicIfNeeded
} from '../utils/imageUtils';

export default function ImageUpload({
    images = [],
    onImagesChange,
    maxImages = MAX_IMAGES,
    disabled = false
}) {
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const fileInputRef = useRef(null);

    const handleFiles = useCallback(async (files) => {
        if (disabled || isProcessing) return;

        setError('');
        setIsProcessing(true);
        
        // Prevent unnecessary processing
        let fileArr = Array.from(files);
        const slotsLeft = maxImages - images.length;
        if (fileArr.length > slotsLeft) {
             fileArr = fileArr.slice(0, slotsLeft);
             setError(`You can only upload up to ${maxImages} images per post.`);
             setTimeout(() => setError(''), 4000);
        }

        const processedFiles = [];
        for (const file of fileArr) {
            processedFiles.push(await convertHeicIfNeeded(file));
        }

        const { validFiles, errors } = validateImages(
            processedFiles,
            images.length
        );

        if (errors.length > 0) {
            setError(errors[0]); // Show first error
            // Clear error after 4 seconds
            setTimeout(() => setError(''), 4000);
        }

        if (validFiles.length > 0) {
            const newImages = validFiles.map(file => ({
                file,
                preview: createPreviewUrl(file),
                id: `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`
            }));

            onImagesChange([...images, ...newImages]);
        }
        
        setIsProcessing(false);
    }, [images, onImagesChange, disabled, maxImages, isProcessing]);

    const handleDragEnter = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!disabled) setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        if (disabled) return;

        const files = e.dataTransfer?.files;
        if (files?.length > 0) {
            handleFiles(files);
        }
    };

    const handleFileInputChange = (e) => {
        const files = e.target.files;
        if (files?.length > 0) {
            handleFiles(files);
        }
        // Reset input so same file can be selected again
        e.target.value = '';
    };

    const handleRemoveImage = (indexToRemove) => {
        // Revoke object URL to prevent memory leaks
        revokePreviewUrl(images[indexToRemove].preview);

        const updatedImages = images.filter((_, index) => index !== indexToRemove);
        onImagesChange(updatedImages);
    };

    const handleClick = () => {
        if (!disabled && images.length < maxImages) {
            fileInputRef.current?.click();
        }
    };

    const canAddMore = images.length < maxImages;

    return (
        <div className="image-upload-container">
            {/* Hidden file input */}
            <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileInputChange}
                style={{ display: 'none' }}
                disabled={disabled}
            />

            {/* Error message */}
            {error && (
                <div className="image-upload-error">
                    <span className="error-icon"><AlertTriangle size={14} /></span>
                    {error}
                </div>
            )}

            {/* Image previews */}
            {images.length > 0 && (
                <div className="image-preview-grid">
                    {images.map((image, index) => (
                        <div key={image.id} className="image-preview-item">
                            <img
                                src={image.preview}
                                alt={`Preview ${index + 1}`}
                                className="image-preview-img"
                            />
                            <button
                                type="button"
                                className="image-remove-btn"
                                onClick={() => handleRemoveImage(index)}
                                disabled={disabled}
                                aria-label="Remove image"
                            >
                                ✕
                            </button>
                            <div className="image-preview-info">
                                {formatFileSize(image.file.size)}
                            </div>
                        </div>
                    ))}

                    {/* Add more button */}
                    {canAddMore && (
                        <button
                            type="button"
                            className="image-add-more-btn"
                            onClick={handleClick}
                            disabled={disabled}
                        >
                            <span className="add-icon">+</span>
                            <span className="add-text">Add</span>
                        </button>
                    )}
                </div>
            )}

            {/* Unified attach + drop - only when no images */}
            {images.length === 0 && (
                <div className="image-upload-compact">
                    <div
                        className={`image-upload-unified ${isDragging ? 'dragging' : ''} ${disabled ? 'disabled' : ''}`}
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onClick={handleClick}
                        role="button"
                        tabIndex={disabled ? -1 : 0}
                        onKeyDown={(e) => {
                            if (disabled) return;
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleClick();
                            }
                        }}
                        aria-label="Drag and drop photos or click to browse"
                    >
                        <div className="image-upload-unified__main">
                            <Paperclip size={16} aria-hidden />
                            <span>{isDragging ? 'Drop photos to attach' : 'Attach photos'}</span>
                        </div>
                        <span className="image-upload-unified__sub">
                            {isDragging ? 'Release to upload' : 'or drag and drop them here'}
                        </span>
                    </div>
                    <p className="image-upload-compact-hint">
                        JPG, PNG, WebP, GIF, HEIC • Max {maxImages} images • 5MB each
                    </p>
                </div>
            )}

            {/* Image count indicator */}
            {images.length > 0 && (
                <div className="image-count-indicator">
                    📷 {images.length}/{maxImages} images attached
                </div>
            )}

            {/* Processing Indicator */}
            {isProcessing && (
                <div style={{ marginTop: '12px', padding: '12px', background: 'var(--bg-secondary)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', border: '1px solid var(--border-light)' }}>
                    <div className="groups-spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }} />
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500 }}>Processing attachment(s)...</span>
                </div>
            )}
        </div>
    );
}
