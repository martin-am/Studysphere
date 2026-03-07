// src/components/ImageCarousel.jsx
import { useState, useRef } from 'react';
import ImageViewer from '../components/ImageViewer';

export default function ImageCarousel({ images = [] }) {
    const [currentSlide, setCurrentSlide] = useState(0);
    const [viewerOpen, setViewerOpen] = useState(false);
    const scrollContainerRef = useRef(null);

    if (!images || images.length === 0) return null;

    const handleScroll = () => {
        if (scrollContainerRef.current) {
            const scrollPosition = scrollContainerRef.current.scrollLeft;
            const width = scrollContainerRef.current.offsetWidth;
            const index = Math.round(scrollPosition / width);
            setCurrentSlide(index);
        }
    };

    const scrollToSlide = (index) => {
        if (scrollContainerRef.current) {
            const width = scrollContainerRef.current.offsetWidth;
            scrollContainerRef.current.scrollTo({
                left: width * index,
                behavior: 'smooth'
            });
            setCurrentSlide(index);
        }
    };

    const handleImageClick = (index) => {
        setCurrentSlide(index);
        setViewerOpen(true);
    };

    // If there's only one image, show the single image layout
    if (images.length === 1) {
        return (
            <>
                <div
                    className="single-image-container"
                    onClick={() => handleImageClick(0)}
                >
                    <img
                        src={images[0]}
                        alt="Post content"
                        className="single-post-image"
                        loading="lazy"
                    />
                </div>
                <ImageViewer
                    images={images}
                    initialIndex={0}
                    isOpen={viewerOpen}
                    onClose={() => setViewerOpen(false)}
                />
            </>
        );
    }

    return (
        <>
            <div className="carousel-wrapper">
                <div
                    className="carousel-container"
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                >
                    {images.map((img, index) => (
                        <div
                            key={index}
                            className="carousel-slide"
                            onClick={() => handleImageClick(index)}
                        >
                            <img
                                src={img}
                                alt={`Slide ${index + 1}`}
                                className="carousel-image"
                                loading="lazy"
                            />
                        </div>
                    ))}
                </div>

                {/* Carousel Navigation Dots */}
                <div className="carousel-dots">
                    {images.map((_, index) => (
                        <button
                            key={index}
                            className={`carousel-dot ${currentSlide === index ? 'active' : ''}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                scrollToSlide(index);
                            }}
                            aria-label={`Go to slide ${index + 1}`}
                        />
                    ))}
                </div>

                {/* Optional: Add counters like "1/5" if many images */}
                <div className="carousel-counter">
                    {currentSlide + 1} / {images.length}
                </div>
            </div>

            <ImageViewer
                images={images}
                initialIndex={currentSlide}
                isOpen={viewerOpen}
                onClose={() => setViewerOpen(false)}
            />
        </>
    );
}
