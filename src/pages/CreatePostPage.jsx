// src/CreatePostPage.jsx
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { checkProfanity } from "../utils/profanityFilter";
import { updateUserProfile, generateRandomUsername } from "../services/userService";
import { compressImage, generateUniqueFilename, revokePreviewUrl } from "../utils/imageUtils";
import ImageUpload from "../components/ImageUpload";
import SignInModal from "../components/SignInModal";
import '../features/feed/CreatePost.css'; // Import the new CSS
import AmenityIcon from '../features/spots/components/AmenityIcon';
// import { studySpots } from "./studySpotsData"; // Removed static import
import { useSpots } from "../features/spots/context/SpotsContext";
import { getAppClientIdSync } from "../services/authService";
// import { floorSpots } from "./floorSpotsData"; // Deprecated


export default function CreatePostPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [postType, setPostType] = useState("generic");
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [images, setImages] = useState([]); // Array of { file, preview, id }
  const [isLoading, setIsLoading] = useState(false);
  // const [uploadProgress, setUploadProgress] = useState(0); // Duplicate removed (this line is effectively deleted by replacing with empty string or just removing)
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const { spots: studySpots } = useSpots(); // Use context data
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  const [eventDetails, setEventDetails] = useState({
    date: "",
    startTime: "",
    endTime: "",
    location: "",
  });

  const [studyGroupDetails, setStudyGroupDetails] = useState({
    subject: "",
    maxMembers: 5,
  });

  // NEW: Room Integration state
  const [selectedBuilding, setSelectedBuilding] = useState("");
  const [selectedFloor, setSelectedFloor] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("");
  const [isCustomRoom, setIsCustomRoom] = useState(false);
  const [customRoomName, setCustomRoomName] = useState("");
  const [customRoomNoise, setCustomRoomNoise] = useState(""); // NEW: Noise Level state
  const [customTags, setCustomTags] = useState(""); // NEW: Tags (comma separated)
  const [customAmenities, setCustomAmenities] = useState({
    hasWifi: true,
    hasOutlets: false,
    hasComputers: false,
    hasWhiteboard: false
  }); // NEW: Amenities checkboxes
  const [roomStatus, setRoomStatus] = useState(""); // 'Free', 'Busy', 'Class'
  const [availableRooms, setAvailableRooms] = useState([]);
  const [availableFloors, setAvailableFloors] = useState([]);


  // NEW: Auth state
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showSignInModal, setShowSignInModal] = useState(false);

  // Check auth on mount
  useEffect(() => {
    // Check if we arrived with a building pre-selected from the map
    if (location.state?.buildingId) {
      setSelectedBuilding(String(location.state.buildingId));
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Sync with Profile Logic
  useEffect(() => {
    const fetchProfileAndInit = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsInitialized(true);
        return;
      }

      // Fetch actual DB state first
      const { data: profile } = await supabase
        .from('users')
        .select('is_anonymous')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profile) {
        const dbAnon = profile.is_anonymous ?? true;
        setIsAnonymous(dbAnon);
        localStorage.setItem("isAnonymous", dbAnon.toString());
      }
      setIsInitialized(true);
    };

    fetchProfileAndInit();
  }, []);

  useEffect(() => {
    const syncWithProfile = async () => {
      if (!isInitialized) return; // Prevent syncing before we've loaded the real state

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const currentAnonStatus = localStorage.getItem("isAnonymous") === "true";
      if (isAnonymous === currentAnonStatus) return;

      // Update DB - only the is_anonymous flag
      await updateUserProfile(user.id, { is_anonymous: isAnonymous });
      localStorage.setItem("isAnonymous", isAnonymous.toString());
      // Trigger a storage event for other tabs to see (like ProfilePage)
      window.dispatchEvent(new Event('storage'));
    };

    syncWithProfile();
  }, [isAnonymous, isInitialized]);

  // Filter available floors when building changes
  useEffect(() => {
    const fetchFloors = async () => {
      if (selectedBuilding) {
        // Fetch building details to get total_floors and has_basement
        const { data: buildingData, error } = await supabase
          .from('spots')
          .select('total_floors, has_basement') // Fetch has_basement
          .eq('spot_id', selectedBuilding)
          .single();

        if (buildingData) {
          const total = buildingData.total_floors || 1;
          // Generate array ['1', '2', ..., 'total']
          const allFloors = Array.from({ length: total }, (_, i) => (i + 1).toString());

          // Prepend '0' if basement exists
          if (buildingData.has_basement) {
            allFloors.unshift('0');
          }

          setAvailableFloors(allFloors);
        } else {
          // Fallback if fetch fails
          setAvailableFloors(['1']);
        }

        setSelectedFloor(""); // Reset floor when building changes
      } else {
        setAvailableFloors([]);
        setSelectedFloor("");
      }
    };
    fetchFloors();
  }, [selectedBuilding]);

  // Fetch rooms when building and floor are selected
  useEffect(() => {
    const fetchRooms = async () => {
      if (selectedBuilding && selectedFloor) {
        const { data, error } = await supabase
          .from('rooms')
          .select('*')
          .eq('spot_id', selectedBuilding)
          .eq('floor_level', selectedFloor)
          .order('name', { ascending: true });

        if (error) {
          console.error("Error fetching rooms:", error);
        } else {
          setAvailableRooms(data || []);
        }
      } else {
        setAvailableRooms([]);
        setSelectedRoom("");
      }
    };
    fetchRooms();
  }, [selectedBuilding, selectedFloor]);


  // Cleanup preview URLs on unmount
  useEffect(() => {
    return () => {
      images.forEach(img => revokePreviewUrl(img.preview));
    };
  }, []);

  /**
   * Upload images to Supabase Storage
   * @param {Array} imageFiles - Array of image objects with file property
   * @returns {Promise<string[]>} Array of public URLs
   */
  const uploadImages = async (imageFiles) => {
    const urls = [];
    const totalImages = imageFiles.length;

    for (let i = 0; i < imageFiles.length; i++) {
      const imageObj = imageFiles[i];
      const file = imageObj.file;

      try {
        // Compress image before upload
        const compressedBlob = await compressImage(file, {
          maxWidth: 1920,
          maxHeight: 1920,
          quality: 0.85
        });

        // Generate unique filename
        const filename = generateUniqueFilename(file.name);
        const filePath = `posts/${filename}`;

        // Upload to Supabase Storage
        const { data, error: uploadError } = await supabase.storage
          .from('post_images')
          .upload(filePath, compressedBlob, {
            contentType: 'image/jpeg',
            upsert: false
          });

        if (uploadError) {
          console.error('Upload error:', uploadError);
          throw uploadError;
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('post_images')
          .getPublicUrl(filePath);

        urls.push(urlData.publicUrl);

        // Update progress
        setUploadProgress(Math.round(((i + 1) / totalImages) * 100));

      } catch (err) {
        console.error(`Failed to upload image ${file.name}:`, err);
        throw new Error(`Failed to upload ${file.name}`);
      }
    }

    return urls;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate content
    // Validation
    if (!content.trim() && images.length === 0) {
      setError("Please add some text or an image to your post.");
      setIsLoading(false);
      return;
    }

    // NEW: Custom Room Validation
    if (isCustomRoom) {
      if (!customRoomName.trim()) {
        setError("Please enter a name for the custom room.");
        setIsLoading(false);
        return;
      }
      if (!customRoomNoise) {
        setError("Please select a noise level for the custom room.");
        setIsLoading(false);
        return;
      }
    }
    if (postType === "event") {
      if (!title || !eventDetails.date || !eventDetails.startTime) {
        setError("Please fill in all required event fields");
        return;
      }
    } else if (postType === "study_group") {
      if (!title || !studyGroupDetails.subject) {
        setError("Please fill in all required study group fields");
        return;
      }
    } else if (postType === "generic" && !content.trim()) {
      setError("Please enter some content");
      return;
    }

    if (selectedRoom === "custom" && !customRoomName.trim()) {
      setError("Please enter a room name for your custom tag");
      return;
    }

    // Check for profanity
    const { isHarmful } = checkProfanity(content);
    if (isHarmful) {
      setError("Your post contains inappropriate language. Please revise and try again.");
      return;
    }

    setIsLoading(true);
    setError("");
    setUploadProgress(0);

    const clientId = getAppClientIdSync();

    try {
      // Build post content
      let postContent = content;

      if (postType === "event") {
        postContent = `EVENT: ${title}\n\nStart: ${eventDetails.date} at ${eventDetails.startTime}\nEnd: ${eventDetails.endTime || "TBD"}\nLocation: ${eventDetails.location || "TBD"}\n\n${content}`;
      } else if (postType === "study_group") {
        postContent = `STUDY GROUP: ${title}\n\nSubject: ${studyGroupDetails.subject}\nMax Members: ${studyGroupDetails.maxMembers}\n\n${content}`;
      } else if (postType === "generic" && title.trim()) {
        // Prepend title for generic posts if it exists
        postContent = `**${title.trim()}**\n\n${content}`;
      }

      // Add room tag info if selected
      if (selectedBuilding && selectedRoom) {
        const building = studySpots.find(b => b.id === Number(selectedBuilding));
        let roomName = "";

        if (isCustomRoom) {
          // Title Case the custom room name
          roomName = customRoomName.trim().replace(/\w\S*/g, (w) => (w.replace(/^\w/, (c) => c.toUpperCase()))) || "Unknown Room";
        } else {
          const room = availableRooms.find(r => r.room_id === Number(selectedRoom));
          roomName = room?.name || "Unknown Room";
        }

        if (building && roomName && roomStatus) {
          const statusText = roomStatus === 'Free' ? '**Free**' : roomStatus === 'Busy' ? '**Busy**' : '**Class**';
          postContent = `${statusText} **${building.name} - ${roomName} is ${roomStatus}**\n\n${postContent}`;
        }
      }


      // Upload images if any
      let imageUrls = [];
      if (images.length > 0) {
        try {
          imageUrls = await uploadImages(images);
        } catch (uploadErr) {
          // If upload fails, continue without images
          console.error('Image upload failed:', uploadErr);
          setError(`Some images couldn't be uploaded: ${uploadErr.message}. Post will be created without images.`);
          // Clear error after 3 seconds and continue
          setTimeout(() => setError(""), 3000);
        }
      }

      // Get current user if authenticated
      const { data: { user } } = await supabase.auth.getUser();

      // Handling room_id for post
      let finalRoomId = selectedRoom === "custom" ? null : (selectedRoom ? Number(selectedRoom) : null);

      // If custom room, handle dynamic insertion via RPC
      if (isCustomRoom && customRoomName.trim() && selectedBuilding && selectedFloor) {
        const { data: roomId, error: rpcError } = await supabase.rpc('get_or_create_room', {
          p_spot_id: Number(selectedBuilding),
          p_floor_level: selectedFloor,
          p_name: customRoomName.trim(),
          p_status: roomStatus || 'Free',
          p_noise_level: customRoomNoise,
          p_tags: customTags.split(',').map(t => t.trim()).filter(t => t),
          p_amenities: Object.keys(customAmenities).filter(k => customAmenities[k])
        });

        if (rpcError) {
          console.error("Error getting/creating room via RPC:", rpcError);
          // Fallback: Just don't link the room if it fails, or show error?
          // For now, log it. The post will go through without a room_id if this fails.
        } else {
          finalRoomId = roomId;
        }
      }

      // Build post data
      const postData = {
        text: postContent,
        post_type: postType,
        user_id: user ? user.id : null,
        client_id: clientId,
        spot_id: selectedBuilding ? Number(selectedBuilding) : null,
        room_id: finalRoomId,
        is_anonymous: isAnonymous,
      };


      // Add images if any were uploaded
      if (imageUrls.length > 0) {
        postData.images = imageUrls;
      }

      // Insert post
      let { data, error: insertError } = await supabase
        .from("feed_posts")
        .insert([postData])
        .select();

      if (insertError) {
        // [Existing fallback logic for data structure errors]
        // If we get a column error, try without the problematic column
        if (insertError.message && insertError.message.includes("images")) {
          // images column might not exist, try without it
          const fallbackData = {
            text: postContent + (imageUrls.length > 0 ? `\n\n[Images: ${imageUrls.join(', ')}]` : ''),
            post_type: postType,
            user_id: user ? user.id : null,
            client_id: clientId,
            spot_id: selectedBuilding ? Number(selectedBuilding) : null,
            room_id: finalRoomId,
            is_anonymous: isAnonymous, // Add is_anonymous to fallback
          };

          const { data: fbData, error: fbError } = await supabase
            .from("feed_posts")
            .insert([fallbackData])
            .select();

          if (fbError) throw fbError;
          data = fbData;
          if (fbError) throw fbError;
          data = fbData;
        } else {
          throw insertError;
        }
      }

      // Success logic: If we have data, proceed with room updates and notifications
      if (data && data[0]) {
        // If tagged a room and set status, update the rooms table
        // Use finalRoomId (the actual ID) not selectedRoom (which might be "custom")
        if (finalRoomId && roomStatus) {
          const { error: roomUpdateError } = await supabase
            .from('rooms')
            .update({
              current_status: roomStatus,
              last_status_update: new Date().toISOString(),
              last_updated_by: user ? user.id : null
            })
            .eq('room_id', finalRoomId);

          if (roomUpdateError) console.error("Error updating room status:", roomUpdateError);
        }

        // Notifications are now handled by a Database Trigger on 'feed_posts' insert.
        // No client-side logic needed here.
      }

      // Cleanup preview URLs
      images.forEach(img => revokePreviewUrl(img.preview));

      // Reset form
      setContent("");
      setTitle("");
      setImages([]);
      setPostType("generic");
      setEventDetails({ date: "", startTime: "", endTime: "", location: "" });
      setStudyGroupDetails({ subject: "", maxMembers: 5 });
      setSelectedBuilding("");
      setSelectedFloor("");
      setSelectedRoom("");
      setIsCustomRoom(false);
      setSelectedRoom("");
      setIsCustomRoom(false);
      setCustomRoomName("");
      setCustomRoomNoise("");
      setRoomStatus("");
      setIsAnonymous(false); // Reset anonymous state

      // Navigate back to feed
      navigate("/feed");
    } catch (err) {
      setError(err.message || "Failed to create post. Please try again.");
      console.error("Post creation error:", err);
    } finally {
      setIsLoading(false);
      setUploadProgress(0);
    }
  };

  const handleImagesChange = (newImages) => {
    // Revoke old preview URLs that are no longer in the new array
    images.forEach(oldImg => {
      if (!newImages.find(newImg => newImg.id === oldImg.id)) {
        revokePreviewUrl(oldImg.preview);
      }
    });
    setImages(newImages);
  };

  return (
    <div className="create-post-container">
      <h1 className="create-post-title">Create a Post</h1>

      {/* Auth Check UI */}
      {authLoading ? (
        <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-secondary)" }}>
          Loading status...
        </div>
      ) : !session ? (
        <div className="auth-card">
          <div style={{
              marginBottom: '20px',
              backgroundColor: 'rgba(255, 193, 7, 0.1)',
              padding: '20px',
              borderRadius: '50%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
          }}>
              <AmenityIcon type="lock" size={40} style={{ stroke: '#ffc107', strokeWidth: 2 }} />
          </div>
          <h3>Account Required</h3>
          <p>
            You must be signed in to contribute to StudySphere. <br />
            Join the community to share updates, events, and find study buddies!
          </p>
          <div className="auth-actions">
            <button
              onClick={() => setShowSignInModal(true)}
              className="btn-primary"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate("/feed")}
              className="btn-secondary"
            >
              Back to Feed
            </button>
          </div>

          {showSignInModal && createPortal(
            <SignInModal
              isOpen={showSignInModal}
              onClose={() => setShowSignInModal(false)}
              onSuccess={() => setShowSignInModal(false)}
            />, document.body
          )}
        </div>
      ) : (
        <>
          {error && <div className="cp-error">{error}</div>}

          {/* Post Type Selector */}
          <div className="cp-type-selector">
            {[
              { id: "generic", label: "Post", iconType: "chat" },
              { id: "event", label: "Event", iconType: "event" },
              // { id: "study_group", label: "Study Group", iconType: "study_group" },
            ].map((type) => (
              <button
                key={type.id}
                className={`cp-type-btn ${postType === type.id ? 'active' : ''}`}
                onClick={() => setPostType(type.id)}
              >
                <span><AmenityIcon type={type.iconType} size={20} /></span>
                {type.label}
              </button>
            ))}
          </div>

          {/* Chat Box / Form */}
          <form onSubmit={handleSubmit} className="cp-form">

            {/* Image Upload Component */}
            <ImageUpload
              images={images}
              onImagesChange={handleImagesChange}
              disabled={isLoading}
            />

            {/* Upload Progress */}
            {isLoading && (
              <div className="upload-progress-container" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="groups-spinner" style={{ width: '22px', height: '22px', borderWidth: '2px', borderColor: '#007bff', borderTopColor: 'transparent' }} />
                  <div className="progress-label" style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>
                    {uploadProgress > 0 ? `Uploading images... ${uploadProgress}%` : `Preparing post...`}
                  </div>
                </div>
                {images.length > 0 && uploadProgress > 0 && (
                  <div className="progress-track" style={{ marginTop: '4px' }}>
                    <div
                      className="progress-fill"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Event Fields */}
            {postType === "event" && (
              <>
                <div className="cp-form-group">
                  <label className="cp-label">Event Title *</label>
                  <input
                    type="text"
                    className="cp-input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Study Session at Library"
                  />
                </div>

                <div className="cp-grid-2">
                  <div className="cp-form-group">
                    <label className="cp-label">Date *</label>
                    <input
                      type="date"
                      className="cp-input"
                      value={eventDetails.date}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, date: e.target.value })
                      }
                    />
                  </div>
                  <div className="cp-form-group">
                    <label className="cp-label">Start Time *</label>
                    <input
                      type="time"
                      className="cp-input"
                      value={eventDetails.startTime}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, startTime: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="cp-grid-2">
                  <div className="cp-form-group">
                    <label className="cp-label">End Time</label>
                    <input
                      type="time"
                      className="cp-input"
                      value={eventDetails.endTime}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, endTime: e.target.value })
                      }
                    />
                  </div>
                  <div className="cp-form-group">
                    <label className="cp-label">Location</label>
                    <input
                      type="text"
                      className="cp-input"
                      value={eventDetails.location}
                      onChange={(e) =>
                        setEventDetails({ ...eventDetails, location: e.target.value })
                      }
                      placeholder="e.g., HBL Room 205"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Study Group Fields */}
            {postType === "study_group" && (
              <>
                <div className="cp-form-group">
                  <label className="cp-label">Group Name *</label>
                  <input
                    type="text"
                    className="cp-input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Calculus II Study Group"
                  />
                </div>

                <div className="cp-grid-2">
                  <div className="cp-form-group">
                    <label className="cp-label">Subject/Topic *</label>
                    <input
                      type="text"
                      className="cp-input"
                      value={studyGroupDetails.subject}
                      onChange={(e) =>
                        setStudyGroupDetails({
                          ...studyGroupDetails,
                          subject: e.target.value,
                        })
                      }
                      placeholder="e.g., Calculus II"
                    />
                  </div>
                  <div className="cp-form-group">
                    <label className="cp-label">Max Members</label>
                    <input
                      type="number"
                      className="cp-input"
                      min="2"
                      max="20"
                      value={studyGroupDetails.maxMembers}
                      onChange={(e) =>
                        setStudyGroupDetails({
                          ...studyGroupDetails,
                          maxMembers: parseInt(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>
              </>
            )}

            {/* Generic Post Title (New) */}
            {postType === "generic" && (
              <div className="cp-form-group">
                <label className="cp-label">Post Title (Optional)</label>
                <input
                  type="text"
                  className="cp-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Give your post a title..."
                />
              </div>
            )}

            {/* Room Tagging Section */}
            <div className="cp-tag-section">
              <label className="cp-label">Tag a Specific Room (Optional)</label>
              <div className="cp-grid-4">
                <div className="cp-form-group">
                  <select
                    className="cp-input"
                    value={selectedBuilding}
                    onChange={(e) => setSelectedBuilding(e.target.value)}
                  >
                    <option value="">Building...</option>
                    {studySpots.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div className="cp-form-group">
                  <select
                    className="cp-input"
                    value={selectedFloor}
                    onChange={(e) => setSelectedFloor(e.target.value)}
                    disabled={!selectedBuilding}
                  >
                    <option value="">Floor...</option>
                    {availableFloors.map(f => (
                      <option key={f} value={f}>{f === '0' ? 'Basement' : `Floor ${f}`}</option>
                    ))}
                  </select>
                </div>
                <div className="cp-form-group">
                  <select
                    className="cp-input"
                    value={selectedRoom}
                    onChange={(e) => {
                      if (e.target.value === "custom") {
                        setIsCustomRoom(true);
                        setSelectedRoom("custom");
                      } else {
                        setIsCustomRoom(false);
                        setSelectedRoom(e.target.value);
                      }
                    }}
                    disabled={!selectedFloor}
                  >
                    <option value="">Room...</option>
                    {availableRooms.map(r => (
                      <option key={r.room_id} value={r.room_id}>{r.name}</option>
                    ))}
                    <option value="custom" style={{ fontWeight: 'bold', color: 'var(--accent-color)' }}>+ User Input</option>
                  </select>
                </div>
                <div className="cp-form-group">
                  <select
                    className="cp-input"
                    value={roomStatus}
                    onChange={(e) => setRoomStatus(e.target.value)}
                    disabled={!selectedRoom}
                  >
                    <option value="">Status...</option>
                    <option value="Free">Free</option>
                    <option value="Busy">Busy</option>
                    <option value="Class">Class</option>
                  </select>
                </div>
              </div>

              {isCustomRoom && (
                <>
                  <div className="cp-grid-2" style={{ marginTop: '10px' }}>
                    <div className="cp-form-group">
                      <label className="cp-label">Room Name *</label>
                      <input
                        type="text"
                        className="cp-input"
                        value={customRoomName}
                        onChange={(e) => setCustomRoomName(e.target.value)}
                        placeholder="e.g. Basement Wing B"
                      />
                    </div>
                    <div className="cp-form-group">
                      <label className="cp-label">Noise Level *</label>
                      <select
                        className="cp-input"
                        value={customRoomNoise}
                        onChange={(e) => setCustomRoomNoise(e.target.value)}
                      >
                        <option value="">Select Level...</option>
                        <option value="quiet">Quiet</option>
                        <option value="moderate">Moderate</option>
                        <option value="loud">Loud</option>
                      </select>
                    </div>
                  </div>

                  <div className="cp-form-group" style={{ marginTop: '10px' }}>
                    <label className="cp-label">Tags (comma separated)</label>
                    <input
                      type="text"
                      className="cp-input"
                      value={customTags}
                      onChange={(e) => setCustomTags(e.target.value)}
                      placeholder="e.g. Hidden, Cozy, Group Tables"
                    />
                  </div>

                  <div className="cp-form-group">
                    <label className="cp-label">Amenities</label>
                    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                      {Object.keys(customAmenities).map(key => (
                        <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.9rem' }}>
                          <input
                            type="checkbox"
                            checked={customAmenities[key]}
                            onChange={(e) => setCustomAmenities({ ...customAmenities, [key]: e.target.checked })}
                          />
                          {key.replace('has', '').replace(/([A-Z])/g, ' $1').trim()}
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Content Textarea */}
            <div className="cp-form-group">
              <label className="cp-label">
                {postType === "event"
                  ? "Event Details & Description *"
                  : postType === "study_group"
                    ? "About Your Study Group *"
                    : "Body Text *"}
              </label>
              <textarea
                className="cp-textarea"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share your thoughts, details, or ask a question..."
              />
            </div>

            {/* Submit Section */}
            <div className="cp-form-section">
              <div className="cp-anonymous-toggle">
                <div className="cp-toggle-container">
                  <div
                    className={`cp-toggle-slider ${isAnonymous ? 'active' : ''}`}
                    onClick={() => setIsAnonymous(!isAnonymous)}
                  >
                    <div className="cp-toggle-knob" />
                  </div>
                  <span className="cp-toggle-label">Post Anonymously</span>
                </div>
                <p className="cp-toggle-hint">
                  {isAnonymous
                    ? "Posting as 'Anonymous User'. This will also update your profile setting."
                    : "Posting with your username. This will also update your profile setting."}
                </p>
              </div>

              <div className="cp-actions">
                <button
                  type="submit"
                  className="btn-submit"
                  disabled={isLoading || !content.trim()}
                >
                  {isLoading ? (uploadProgress > 0 ? "Uploading..." : "Posting...") : "Create Post"}
                </button>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => navigate("/feed")}
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </>
      )}
    </div>
  );
}