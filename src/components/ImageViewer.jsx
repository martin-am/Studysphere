// src/components/ImageViewer.jsx
// A premium lightbox component for viewing images in full screen

import { useState, useEffect, useCallback } from 'react';

export default function ImageViewer({
    images = [],
    initialIndex = 0,
    isOpen,
    onClose,
    allowZoom = true
}) {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [isZoomed, setIsZoomed] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Reset index when opening with new images
    useEffect(() => {
        if (isOpen) {
            setCurrentIndex(initialIndex);
            setIsZoomed(false);
            setIsLoading(true);
        }
    }, [isOpen, initialIndex]);

    // Keyboard navigation
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e) => {
            switch (e.key) {
                case 'ArrowLeft':
                    goToPrevious();
                    break;
                case 'ArrowRight':
                    goToNext();
                    break;
                case 'Escape':
                    onClose();
                    break;
                default:
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, currentIndex]);

    // Prevent body scroll when open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const goToPrevious = useCallback(() => {
        setIsLoading(true);
        setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    }, [images.length]);

    const goToNext = useCallback(() => {
        setIsLoading(true);
        setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    }, [images.length]);

    const toggleZoom = () => {
        if (!allowZoom) return;
        setIsZoomed(!isZoomed);
    };

    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    if (!isOpen || images.length === 0) return null;

    const currentImage = images[currentIndex];
    const hasMultiple = images.length > 1;

    return (
        <div
            className="image-viewer-overlay"
            onClick={handleBackdropClick}
        >
            {/* Close button */}
            <button
                className="image-viewer-close"
                onClick={onClose}
                aria-label="Close viewer"
            >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
            </button>

            {/* Image counter */}
            {hasMultiple && (
                <div className="image-viewer-counter">
                    {currentIndex + 1} / {images.length}
                </div>
            )}

            {/* Navigation arrows */}
            {hasMultiple && (
                <>
                    <button
                        className="image-viewer-nav image-viewer-prev"
                        onClick={goToPrevious}
                        aria-label="Previous image"
                    >
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="15 18 9 12 15 6" />
                        </svg>
                    </button>
                    <button
                        className="image-viewer-nav image-viewer-next"
                        onClick={goToNext}
                        aria-label="Next image"
                    >
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="9 18 15 12 9 6" />
                        </svg>
                    </button>
                </>
            )}

            {/* Main image container */}
            <div className={`image-viewer-content ${allowZoom && isZoomed ? 'zoomed' : ''}`}>
                {isLoading && (
                    <div className="image-viewer-loading">
                        <div className="loading-spinner" />
                    </div>
                )}
                <img
                    src={currentImage}
                    alt={`Image ${currentIndex + 1}`}
                    className="image-viewer-img"
                    onClick={toggleZoom}
                    onLoad={() => setIsLoading(false)}
                    style={{ cursor: allowZoom ? (isZoomed ? 'zoom-out' : 'zoom-in') : 'default' }}
                />
            </div>

            {/* Thumbnail strip */}
            {hasMultiple && (
                <div className="image-viewer-thumbnails">
                    {images.map((image, index) => (
                        <button
                            key={index}
                            className={`thumbnail-btn ${index === currentIndex ? 'active' : ''}`}
                            onClick={() => {
                                setIsLoading(true);
                                setCurrentIndex(index);
                            }}
                        >
                            <img
                                src={image}
                                alt={`Thumbnail ${index + 1}`}
                                className="thumbnail-img"
                            />
                        </button>
                    ))}
                </div>
            )}

            {/* Zoom indicator */}
            {allowZoom && (
                <div className="image-viewer-zoom-hint">
                    {isZoomed ? 'Click to zoom out' : 'Click image to zoom'}
                </div>
            )}
        </div>
    );
}
