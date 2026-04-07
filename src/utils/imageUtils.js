// src/utils/imageUtils.js
// Utility functions for image handling - compression, validation, and processing

/**
 * Maximum file size in bytes (5MB)
 */
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * Maximum number of images per post
 */
export const MAX_IMAGES = 4;

/**
 * Allowed image MIME types
 */
export const ALLOWED_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/heic',
    'image/heif'
];

/**
 * Converts HEIC/HEIF images to JPEG if necessary.
 * @param {File} file - The file to convert
 * @returns {Promise<File>} The converted JPEG file or original file
 */
export async function convertHeicIfNeeded(file) {
    if (!file) return file;
    const filename = file.name.toLowerCase();
    const isHeic = file.type === 'image/heic' || file.type === 'image/heif' || filename.endsWith('.heic') || filename.endsWith('.heif');
    
    if (isHeic) {
        try {
            // Use the modernized heic-to library which has an up-to-date libheif built in
            const heicModule = await import('heic-to');
            const heicTo = heicModule.heicTo || heicModule.default?.heicTo;

            // Load file into memory ArrayBuffer to bypass browser file read constraints
            const buffer = await file.arrayBuffer();
            const memoryBlob = new Blob([buffer], { type: file.type || 'image/heic' });

            const convertedBlob = await heicTo({
                blob: memoryBlob,
                type: 'image/jpeg',
                quality: 0.8
            });
            
            const blobToUse = Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob;
            return new File([blobToUse], file.name.replace(/\.heic$|\.heif$/i, '.jpg'), { type: 'image/jpeg' });
        } catch (error) {
            console.error("HEIC conversion failed:", error);
            alert("HEIC Conversion Failed: " + (error.message || error.toString()) + "\nThe new conversion engine still couldn't parse this specific format.");
            return file;
        }
    }
    return file;
}


/**
 * Validates an image file
 * @param {File} file - The file to validate
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateImage(file) {
    if (!file) {
        return { valid: false, error: 'No file provided' };
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
        return {
            valid: false,
            error: `Invalid file type. Allowed: JPG, PNG, WebP, GIF, HEIC`
        };
    }

    if (file.size > MAX_FILE_SIZE) {
        const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
        return {
            valid: false,
            error: `File too large (${sizeMB}MB). Maximum size is 5MB.`
        };
    }

    return { valid: true };
}

/**
 * Validates multiple image files
 * @param {File[]} files - Array of files to validate
 * @param {number} currentCount - Current number of images already selected
 * @returns {{ valid: boolean, errors: string[], validFiles: File[] }}
 */
export function validateImages(files, currentCount = 0) {
    const errors = [];
    const validFiles = [];

    if (currentCount + files.length > MAX_IMAGES) {
        errors.push(`You can only upload up to ${MAX_IMAGES} images per post.`);
        // Only take what fits
        files = Array.from(files).slice(0, MAX_IMAGES - currentCount);
    }

    for (const file of files) {
        const result = validateImage(file);
        if (result.valid) {
            validFiles.push(file);
        } else {
            errors.push(`${file.name}: ${result.error}`);
        }
    }

    return {
        valid: errors.length === 0,
        errors,
        validFiles
    };
}

/**
 * Compresses an image to reduce file size
 * Uses canvas to resize and compress the image
 * @param {File} file - The image file to compress
 * @param {Object} options - Compression options
 * @param {number} options.maxWidth - Maximum width (default: 1920)
 * @param {number} options.maxHeight - Maximum height (default: 1920)
 * @param {number} options.quality - JPEG quality 0-1 (default: 0.85)
 * @returns {Promise<Blob>}
 */
export async function compressImage(file, options = {}) {
    const {
        maxWidth = 1920,
        maxHeight = 1920,
        quality = 0.85
    } = options;

    return new Promise((resolve, reject) => {
        const img = new Image();
        const reader = new FileReader();

        reader.onload = (e) => {
            img.src = e.target.result;
        };

        img.onload = () => {
            let { width, height } = img;

            // Calculate new dimensions while maintaining aspect ratio
            if (width > maxWidth) {
                height = (height * maxWidth) / width;
                width = maxWidth;
            }
            if (height > maxHeight) {
                width = (width * maxHeight) / height;
                height = maxHeight;
            }

            // Create canvas and draw resized image
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            // Convert to blob
            canvas.toBlob(
                (blob) => {
                    if (blob) {
                        resolve(blob);
                    } else {
                        reject(new Error('Failed to compress image'));
                    }
                },
                'image/jpeg',
                quality
            );
        };

        img.onerror = () => {
            reject(new Error('Failed to load image'));
        };

        reader.onerror = () => {
            reject(new Error('Failed to read file'));
        };

        reader.readAsDataURL(file);
    });
}

/**
 * Creates a preview URL for an image file
 * @param {File} file - The image file
 * @returns {string} Object URL for preview
 */
export function createPreviewUrl(file) {
    return URL.createObjectURL(file);
}

/**
 * Revokes a preview URL to free memory
 * @param {string} url - The object URL to revoke
 */
export function revokePreviewUrl(url) {
    URL.revokeObjectURL(url);
}

/**
 * Generates a unique filename for upload
 * @param {string} originalName - Original filename
 * @returns {string} Unique filename
 */
export function generateUniqueFilename(originalName) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const extension = originalName.split('.').pop()?.toLowerCase() || 'jpg';
    return `${timestamp}-${random}.${extension}`;
}

/**
 * Gets the aspect ratio class for image grid layout
 * @param {number} imageCount - Number of images
 * @returns {string} CSS class name
 */
export function getImageGridClass(imageCount) {
    switch (imageCount) {
        case 1:
            return 'image-grid-single';
        case 2:
            return 'image-grid-double';
        case 3:
            return 'image-grid-triple';
        case 4:
        default:
            return 'image-grid-quad';
    }
}

/**
 * Formats file size for display
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted size string
 */
export function formatFileSize(bytes) {
    if (bytes < 1024) {
        return bytes + ' B';
    } else if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(1) + ' KB';
    } else {
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }
}
