// src/components/SpotHero.jsx
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import defaultImage from '../../../assets/default.png';

export function getHeroImage(spot, building) {
    let url = spot?.imageUrl || building?.imageUrl;
    if (!url) return defaultImage;
    
    // Aggressively compress and clamp large Unsplash URLs to save memory/storage bandwidth
    if (url.includes('unsplash.com')) {
        if (!url.includes('w=')) {
            const separator = url.includes('?') ? '&' : '?';
            url = `${url}${separator}auto=format&fit=crop&w=400&q=60`;
        } else {
            // Force downscale existing queries
            url = url.replace(/w=\d+/, 'w=400').replace(/q=\d+/, 'q=60');
        }
    }
    
    return url;
}

export default function SpotHero({
    spot,
    building,
    layoutIdPrefix,
    height = '200px',
    children
}) {
    // Determine the image source logic
    // We use a key to trigger animation when the *source* changes
    const imageSrc = useMemo(() => getHeroImage(spot, building), [spot?.id, building?.id]);
    const isLoading = !spot && !building; // Skeleton state if both missing? Or just use default.

    // Layout IDs for Shared Element Transition
    // If layoutIdPrefix is provided, we attach it to the motion elements
    const containerLayoutId = layoutIdPrefix ? `${layoutIdPrefix}-container` : undefined;
    const imageLayoutId = layoutIdPrefix ? `${layoutIdPrefix}-image` : undefined;

    return (
        <motion.div
            layoutId={containerLayoutId}
            style={{
                position: 'relative',
                height: height,
                width: '100%',
                backgroundColor: '#0c2340',
                overflow: 'hidden'
            }}
        >
            <AnimatePresence mode="popLayout">
                <motion.div
                    key={imageSrc} // Animate when image changes
                    layoutId={imageLayoutId}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4 }}
                    style={{
                        position: 'absolute',
                        top: 0, left: 0, right: 0, bottom: 0,
                        backgroundImage: `url(${imageSrc})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                    }}
                >
                    {/* Gradient Overlay */}
                    <div style={{
                        position: 'absolute',
                        top: 0, left: 0, right: 0, bottom: 0,
                        background: 'linear-gradient(to top, rgba(0,0,0,0.8), rgba(0,0,0,0.2) 60%, rgba(0,0,0,0.1))'
                    }} />
                </motion.div>
            </AnimatePresence>

            {/* Content Overlay (Title, Buttons etc passed as children) */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}>
                {children}
            </div>

            {/* Skeleton Overlay if loading */}
            {isLoading && (
                <div style={{
                    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: '#0c2340',
                    zIndex: 20
                }} />
            )}
        </motion.div>
    );
}
