// src/components/ImageGrid.jsx
// A responsive image grid component for displaying post images

import { useState } from 'react';
import ImageViewer from '../components/ImageViewer';

export default function ImageGrid({ images = [] }) {
    const [viewerOpen, setViewerOpen] = useState(false);
    const [viewerIndex, setViewerIndex] = useState(0);

    if (!images || images.length === 0) return null;

    const handleImageClick = (index) => {
        setViewerIndex(index);
        setViewerOpen(true);
    };

    const getGridClass = () => {
        switch (images.length) {
            case 1:
                return 'feed-image-grid feed-image-grid-1';
            case 2:
                return 'feed-image-grid feed-image-grid-2';
            case 3:
                return 'feed-image-grid feed-image-grid-3';
            case 4:
            default:
                return 'feed-image-grid feed-image-grid-4';
        }
    };

    return (
        <>
            <div className={getGridClass()}>
                {images.slice(0, 4).map((imageUrl, index) => (
                    <div
                        key={index}
                        className={`feed-image-item ${index === 0 && images.length === 3 ? 'feed-image-main' : ''}`}
                        onClick={() => handleImageClick(index)}
                    >
                        <img
                            src={imageUrl}
                            alt={`Post image ${index + 1}`}
                            className="feed-image"
                            loading="lazy"
                        />
                        {/* Show overlay for last image if more than 4 */}
                        {index === 3 && images.length > 4 && (
                            <div className="feed-image-more">
                                +{images.length - 4}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <ImageViewer
                images={images}
                initialIndex={viewerIndex}
                isOpen={viewerOpen}
                onClose={() => setViewerOpen(false)}
            />
        </>
    );
}
