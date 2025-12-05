# Photo Upload Feature for StudySphere

## Overview
This document outlines the implementation plan for adding photo upload capabilities to the StudySphere feed posts. Users will be able to upload images when creating posts (events, study groups, or generic posts).

## Requirements

### User Stories
1. As a user, I want to **upload photos** when creating a post to make my content more engaging
2. As a user, I want to **preview photos** before posting them
3. As a user, I want to **view photos** in feed posts with a clean, responsive layout
4. As a user, I want to **zoom/expand photos** to see them in full resolution

### Technical Requirements
- Support for common image formats (JPG, PNG, WEBP, GIF)
- Image size limit: 5MB per image
- Maximum 4 images per post
- Image compression/optimization before upload
- Secure storage using Supabase Storage
- Responsive image display in feed

---

## Implementation Plan

### 1. Supabase Storage Setup

#### Create Storage Bucket
You need to create a storage bucket in Supabase for post images:

1. Go to Supabase Dashboard → Storage
2. Create a new bucket named `post-images`
3. Set the bucket to **public** (for easy image access)
4. Configure policies:
   - **Insert**: Allow authenticated and anonymous users to upload
   - **Select**: Allow public read access
   - **Delete**: Allow users to delete their own images

#### Storage Policies (SQL)
```sql
-- Allow anyone to upload images
CREATE POLICY "Allow public uploads"
ON storage.objects FOR INSERT
TO public
WITH CHECK (bucket_id = 'post-images');

-- Allow public read access
CREATE POLICY "Allow public downloads"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'post-images');

-- Allow users to delete their own images
CREATE POLICY "Allow users to delete own images"
ON storage.objects FOR DELETE
TO public
USING (bucket_id = 'post-images');
```

---

### 2. Database Schema Changes

Update the `feed_posts` table to include an `images` column:

```sql
-- Add images column to feed_posts table
ALTER TABLE feed_posts 
ADD COLUMN images TEXT[];

-- The images column will store an array of image URLs
```

---

### 3. Frontend Components

#### 3.1 Image Upload Component
Create a new component for handling image uploads with preview.

**File**: `src/components/ImageUpload.jsx`

Features:
- Drag & drop support
- Click to upload
- Image preview with thumbnails
- Remove uploaded images
- Validation (file type, size, count)

#### 3.2 Update CreatePostModal
Integrate the ImageUpload component into the existing `CreatePostModal.jsx`:
- Add image upload section
- Handle image state
- Upload images to Supabase Storage
- Store image URLs in database with post

#### 3.3 Update FeedCard Component
Update `FeedCard.jsx` to display images:
- Image grid layout (1-4 images)
- Responsive design
- Click to expand/zoom
- Lazy loading for performance

#### 3.4 Image Viewer Modal
Create a lightbox/modal for viewing full-size images:
- Full-screen view
- Navigation between images
- Zoom controls
- Close on background click

---

### 4. Implementation Steps

#### Step 1: Setup Supabase Storage
- [ ] Create `post-images` bucket in Supabase
- [ ] Configure storage policies
- [ ] Test upload/download permissions

#### Step 2: Update Database Schema
- [ ] Add `images` column to `feed_posts` table
- [ ] Test with sample data

#### Step 3: Create Image Upload Component
- [ ] Build `ImageUpload.jsx` component
- [ ] Implement drag & drop
- [ ] Add image preview
- [ ] Add validation logic

#### Step 4: Update CreatePostModal
- [ ] Integrate ImageUpload component
- [ ] Add image upload to Supabase Storage
- [ ] Store image URLs in database
- [ ] Handle upload errors

#### Step 5: Update FeedCard Display
- [ ] Add image grid layout
- [ ] Make images responsive
- [ ] Add click handlers

#### Step 6: Create Image Viewer
- [ ] Build ImageViewer modal component
- [ ] Add navigation controls
- [ ] Test on mobile and desktop

#### Step 7: Testing
- [ ] Test image upload flow
- [ ] Test different image counts (1, 2, 3, 4)
- [ ] Test file validation
- [ ] Test on mobile devices
- [ ] Test image display in feed

---

## File Structure

```
src/
├── components/
│   ├── ImageUpload.jsx          (NEW - Image upload with preview)
│   ├── ImageViewer.jsx           (NEW - Lightbox/modal for images)
│   └── FeedCard.jsx              (UPDATE - Display images)
├── CreatePostModal.jsx           (UPDATE - Add image upload)
├── utils/
│   └── imageUtils.js             (NEW - Image compression, validation)
└── supabaseClient.js             (EXISTING)
```

---

## Image Upload Flow

1. **User selects/drops images** → `ImageUpload.jsx` validates files
2. **Images are previewed** → User can remove unwanted images
3. **User submits post** → Images are compressed (if needed)
4. **Upload to Supabase Storage** → Get public URLs
5. **Create post in database** → Store URLs in `images` array
6. **Post appears in feed** → Images displayed in `FeedCard`

---

## Security Considerations

1. **File Type Validation**: Only allow image formats
2. **File Size Limits**: Max 5MB per image
3. **Content Moderation**: Consider adding image moderation for inappropriate content
4. **Anonymous Users**: Track uploads by `anon_client_uuid` to prevent abuse
5. **Rate Limiting**: Limit number of uploads per user/hour

---

## Performance Optimization

1. **Image Compression**: Compress images before upload using browser APIs
2. **Lazy Loading**: Only load images when they enter viewport
3. **Thumbnail Generation**: Consider generating thumbnails for faster loading
4. **CDN**: Supabase Storage includes CDN for fast delivery

---

## Future Enhancements

- [ ] Multiple image selection at once
- [ ] Image cropping/editing tools
- [ ] GIF support with preview
- [ ] Image captions
- [ ] Image search/filter in feed
- [ ] Image download functionality
- [ ] Share image directly

---

## Resources

- [Supabase Storage Documentation](https://supabase.com/docs/guides/storage)
- [React File Upload Best Practices](https://react.dev/)
- [Image Optimization Guide](https://web.dev/fast/)