# Photo Upload Feature for StudySphere

## ✅ Implementation Complete

This document describes the photo upload feature implementation for StudySphere feed posts.

---

## Quick Start

### 1. Database Setup (Required)

Run this SQL in your Supabase SQL Editor to add the `images` column:

```sql
-- Add images column to feed_posts table
ALTER TABLE feed_posts 
ADD COLUMN IF NOT EXISTS images TEXT[];
```

### 2. Storage Bucket Setup (Required)

1. Go to **Supabase Dashboard → Storage**
2. Create a new bucket named **`post_images`**
3. Set the bucket to **Public** (for easy image access)
4. Add these storage policies in **Storage → Policies**:

```sql
-- Allow public uploads
CREATE POLICY "Allow public uploads"
ON storage.objects FOR INSERT
TO public
WITH CHECK (bucket_id = 'post_images');

-- Allow public downloads  
CREATE POLICY "Allow public downloads"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'post_images');

-- Allow delete (optional)
CREATE POLICY "Allow public deletes"
ON storage.objects FOR DELETE
TO public
USING (bucket_id = 'post_images');
```

---

## Features Implemented

### ✅ Image Upload Component (`ImageUpload.jsx`)
- **Drag & drop** support for easy image selection
- **Click to browse** files from device
- **Live preview** thumbnails with file size info
- **Remove images** before posting
- **Validation**: Max 4 images, 5MB each, JPG/PNG/WebP/GIF
- **Error feedback** with animated alerts

### ✅ Image Compression (`imageUtils.js`)
- Automatic **client-side compression** before upload
- Reduces bandwidth and storage costs
- Maximum dimensions: 1920x1920
- JPEG quality: 85%

### ✅ Image Viewer/Lightbox (`ImageViewer.jsx`)
- **Full-screen** image viewing
- **Keyboard navigation** (arrow keys, Escape)
- **Zoom in/out** on click
- **Thumbnail strip** for multi-image posts
- **Loading spinner** for large images
- **Mobile-friendly** touch support

### ✅ Image Grid Display (`ImageGrid.jsx`)
- **Responsive layouts** for 1-4 images
- **Instagram-style** grid arrangements
- **Hover effects** with subtle zoom
- **"+N more"** indicator for posts with 5+ images

### ✅ Supabase Storage Integration
- Images uploaded to `post-images` bucket
- **Unique filenames** with timestamps
- **Public URLs** stored in database
- **Progress tracking** during upload

### ✅ Dark Mode Support
- All components fully themed for dark mode
- Smooth transitions between themes

---

## File Structure

```
src/
├── components/
│   ├── ImageUpload.jsx          ✅ NEW - Drag & drop upload
│   ├── ImageViewer.jsx          ✅ NEW - Lightbox/modal
│   ├── ImageGrid.jsx            ✅ NEW - Feed image display
│   └── FeedCard.jsx             ✅ UPDATED - Now shows images
├── utils/
│   ├── imageUtils.js            ✅ NEW - Compression, validation
│   └── profanityFilter.js       (existing)
├── CreatePostPage.jsx           ✅ UPDATED - Full image upload flow
├── index.css                    ✅ UPDATED - Image component styles
└── supabaseClient.js            (existing)
```

---

## How It Works

### Upload Flow
1. User drags/drops or clicks to select images
2. Images are validated (type, size, count)
3. Previews are shown with file sizes
4. On post submit:
   - Images are compressed client-side
   - Uploaded to Supabase Storage
   - Public URLs stored in `feed_posts.images` array
5. Post appears in feed with images

### Display Flow
1. `FeedPage` fetches posts from `feed_posts`
2. Posts with `images` array are passed to `FeedCard`
3. `FeedCard` renders `ImageGrid` component
4. Clicking an image opens `ImageViewer` lightbox

---

## Technical Details

### Image Limits
- **Max images per post**: 4
- **Max file size**: 5MB per image
- **Allowed formats**: JPG, PNG, WebP, GIF

### Compression Settings
- **Max dimensions**: 1920 × 1920 pixels
- **Output format**: JPEG
- **Quality**: 85%

### Storage Path
Images are stored at: `post_images/posts/{timestamp}-{random}.jpg`

---

## CSS Classes Reference

### ImageUpload
- `.image-upload-container` - Main wrapper
- `.image-upload-dropzone` - Drag & drop area
- `.image-upload-dropzone.dragging` - Active drag state
- `.image-preview-grid` - Preview thumbnails grid
- `.image-preview-item` - Individual preview
- `.image-remove-btn` - Delete button
- `.image-count-indicator` - "X/4 images" badge

### ImageViewer
- `.image-viewer-overlay` - Full-screen backdrop
- `.image-viewer-img` - Main displayed image
- `.image-viewer-nav` - Previous/Next buttons
- `.image-viewer-thumbnails` - Bottom thumbnail strip
- `.thumbnail-btn.active` - Current thumbnail

### ImageGrid (Feed)
- `.feed-image-grid` - Container with layouts
- `.feed-image-grid-1` through `.feed-image-grid-4` - Layout variants
- `.feed-image-item` - Individual image wrapper
- `.feed-image-more` - "+N more" overlay

---

## Fallback Handling

If the `images` column doesn't exist in the database:
- The app stores image URLs in the post text as fallback
- Posts will still be created successfully
- Images appear as URLs until the column is added

---

## Future Enhancements

- [ ] Image cropping/editing before upload
- [ ] Video upload support
- [ ] Image captions
- [ ] Download functionality
- [ ] Share individual images
- [ ] Image search in feed

---

## Troubleshooting

### Images not uploading?
1. Check that `post-images` bucket exists in Supabase
2. Verify storage policies are set correctly
3. Check browser console for specific errors

### Images not displaying?
1. Run the ALTER TABLE script to add `images` column
2. Verify the bucket is set to **Public**
3. Check that URLs are accessible directly

### Upload too slow?
- Images are compressed before upload
- Large images (5MB) may take longer on slow connections
- Consider reducing MAX_FILE_SIZE in `imageUtils.js`