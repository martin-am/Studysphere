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
import { MapPin, SquarePen, LayoutGrid, Grid3X3, List as ListIcon, Plus, Search, X } from "lucide-react";
import '../features/feed/CreatePost.css'; // Import the new CSS
import AmenityIcon from '../features/spots/components/AmenityIcon';
// import { studySpots } from "./studySpotsData"; // Removed static import
import { useSpots } from "../features/spots/context/SpotsContext";
import { getAppClientIdSync } from "../services/authService";
// import { floorSpots } from "./floorSpotsData"; // Deprecated
import { getHeroImage } from "../features/spots/components/SpotHero";


export default function CreatePostPage() {
  const navigate = useNavigate();
  const locationState = useLocation();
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
  const [locationQuery, setLocationQuery] = useState("");
  const [locationOptions, setLocationOptions] = useState([]);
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
  const [roomStatus, setRoomStatus] = useState(""); // 'Free'(displayed as Available), 'Busy', 'Class'
  const [availableFloors, setAvailableFloors] = useState([]);

  // NEW: Location modals state
  const [isBuildingModalOpen, setIsBuildingModalOpen] = useState(false);
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [buildingViewMode, setBuildingViewMode] = useState('grid');
  const [roomViewMode, setRoomViewMode] = useState('list');
  const [modalSearchQuery, setModalSearchQuery] = useState("");

  // Map Integration - check passed state on mount
  useEffect(() => {
    if (locationState.state?.buildingId) {
      setSelectedBuilding(locationState.state.buildingId.toString());
    }
  }, [locationState.state]);


  // NEW: Auth state
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showSignInModal, setShowSignInModal] = useState(false);

  // Check auth on mount
  useEffect(() => {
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

  const handleAnonymousToggle = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setShowSignInModal(true);
      return;
    }
    setIsAnonymous((prev) => !prev);
  };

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

  // Build searchable room/location options.
  useEffect(() => {
    const fetchLocationOptions = async () => {
      const { data, error } = await supabase
        .from("rooms")
        .select("room_id, spot_id, floor_level, name, image_url")
        .order("name", { ascending: true })
        .limit(1200);

      if (error) {
        console.error("Error loading room options:", error);
        return;
      }

      const nextOptions = (data || [])
        .map((room) => {
          const building = studySpots.find((b) => b.id === Number(room.spot_id));
          if (!building) return null;
          const floorLabel = room.floor_level === "0" ? "Basement" : `Floor ${room.floor_level}`;
          return {
            roomId: String(room.room_id),
            spotId: String(room.spot_id),
            floorLevel: String(room.floor_level),
            label: `${building.name} - ${floorLabel} - ${room.name}`,
            roomName: room.name,
            imageUrl: room.image_url,
          };
        })
        .filter(Boolean);

      setLocationOptions(nextOptions);
    };

    if (studySpots.length > 0) {
      fetchLocationOptions();
    }
  }, [studySpots]);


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

  const buildEventTimestamp = (dateValue, timeValue) => {
    if (!dateValue || !timeValue) return null;
    const timestamp = new Date(`${dateValue}T${timeValue}`);
    if (Number.isNaN(timestamp.getTime())) return null;
    return timestamp.toISOString();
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
          const selectedLocation = locationOptions.find((opt) => opt.roomId === String(selectedRoom));
          roomName = selectedLocation?.label.split(" - ").slice(2).join(" - ") || "Unknown Room";
        }

        if (building && roomName && roomStatus) {
          const statusLabel = roomStatus === 'Free' ? 'Available' : roomStatus;
          const statusText = roomStatus === 'Free' ? '**Available**' : roomStatus === 'Busy' ? '**Busy**' : '**Class**';
          postContent = `${statusText} **${building.name} - ${roomName} is ${statusLabel}**\n\n${postContent}`;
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
        if (postType === "event" && user) {
          const eventStart = buildEventTimestamp(eventDetails.date, eventDetails.startTime);
          const eventEnd = buildEventTimestamp(eventDetails.date, eventDetails.endTime);
          const eventPayload = {
            created_by: user.id,
            title: title?.trim() || "Untitled Event",
            description: content?.trim() || null,
            event_type: "study",
            start_time: eventStart || new Date().toISOString(),
            end_time: eventEnd || eventStart || new Date().toISOString(),
            is_cancelled: false,
            feed_post_id: data[0].id,
          };

          const { data: createdEvent, error: eventInsertError } = await supabase
            .from('events')
            .insert([eventPayload])
            .select('event_id')
            .maybeSingle();

          if (eventInsertError) {
            console.error("Error creating linked event row:", eventInsertError);
          } else if (createdEvent?.event_id) {
            const { error: attendanceError } = await supabase
              .from('event_attendees')
              .insert([{
                event_id: createdEvent.event_id,
                user_id: user.id,
                status: 'attending'
              }]);
            if (attendanceError) {
              console.error("Error creating creator attendance row:", attendanceError);
            }
          }
        }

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
      setLocationQuery("");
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
    <div className={`create-post-container${!session && !authLoading ? " create-post-container--guest" : ""}`}>
      {/* Auth Check UI */}
      {authLoading ? (
        <div className="create-post-auth-loading">Checking your session…</div>
      ) : !session ? (
        <>
          <h1 className="create-post-title">Create a post</h1>
          <div className="auth-prompt" role="status">
          <div className="auth-prompt__icon-wrap" aria-hidden>
            <SquarePen size={26} strokeWidth={1.75} />
          </div>
          <div className="auth-prompt__body">
            <h2 className="auth-prompt__heading">Sign in to contribute</h2>
            <p className="auth-prompt__subtitle">
              Posts are tied to your account so the feed stays trustworthy for the UConn community.
              Sign in to share updates, events, and study meetups.
            </p>
            <div className="auth-prompt__actions">
              <button
                type="button"
                className="auth-prompt__cta"
                onClick={() => setShowSignInModal(true)}
              >
                Sign in
              </button>
              <button
                type="button"
                className="auth-prompt__ghost"
                onClick={() => navigate("/feed")}
              >
                Back to feed
              </button>
            </div>
          </div>

          </div>
        </>
      ) : (
        <>
          <header className="cp-page-head">
            <h1 className="create-post-title">Create a post</h1>
            <p className="cp-page-lead">
              Write something for the feed, or switch to <strong>Event</strong> if you’re sharing a time and place.
            </p>
          </header>

          {error && <div className="cp-error">{error}</div>}

          <nav className="cp-tabs" aria-label="Post type" role="tablist">
            {[
              { id: "generic", label: "Post", iconType: "chat" },
              { id: "event", label: "Event", iconType: "event" },
            ].map((type) => (
              <button
                key={type.id}
                type="button"
                role="tab"
                aria-selected={postType === type.id}
                className={`cp-tab ${postType === type.id ? "cp-tab--active" : ""}`}
                onClick={() => setPostType(type.id)}
              >
                <AmenityIcon type={type.iconType} size={18} />
                <span>{type.label}</span>
              </button>
            ))}
          </nav>

          <form onSubmit={handleSubmit} className="cp-form cp-form-sheet">

            {postType === "event" && (
              <section className="cp-section" aria-labelledby="cp-sec-event">
                <div className="cp-section__head">
                  <h2 id="cp-sec-event" className="cp-section__title">When &amp; where</h2>
                  <p className="cp-section__hint">Students use this to find your event on campus.</p>
                </div>
                <div className="cp-form-group">
                  <label className="cp-label">Event title *</label>
                  <input
                    type="text"
                    className="cp-input cp-input--title"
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
                    <label className="cp-label">Start time *</label>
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
                    <label className="cp-label">End time</label>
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
              </section>
            )}

            {postType === "study_group" && (
              <section className="cp-section" aria-labelledby="cp-sec-sg">
                <div className="cp-section__head">
                  <h2 id="cp-sec-sg" className="cp-section__title">Study group</h2>
                </div>
                <div className="cp-form-group">
                  <label className="cp-label">Group name *</label>
                  <input
                    type="text"
                    className="cp-input cp-input--title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Calculus II Study Group"
                  />
                </div>

                <div className="cp-grid-2">
                  <div className="cp-form-group">
                    <label className="cp-label">Subject *</label>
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
                    <label className="cp-label">Max members</label>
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
              </section>
            )}

            <section className="cp-section" aria-labelledby="cp-sec-write">
              <div className="cp-section__head">
                <h2 id="cp-sec-write" className="cp-section__title">
                  {postType === "event"
                    ? "Description"
                    : postType === "study_group"
                      ? "Details"
                      : "Your post"}
                </h2>
                <p className="cp-section__hint">
                  {postType === "event" || postType === "study_group"
                    ? "This text appears on the feed with your event or group info."
                    : "The message is required. Add an optional headline above if you want one."}
                </p>
              </div>
              {postType === "generic" && (
                <div className="cp-form-group">
                  <label className="cp-label">Title <span className="cp-label__opt">(optional)</span></label>
                  <input
                    type="text"
                    className="cp-input cp-input--title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Short headline — optional"
                  />
                </div>
              )}
              {/* NEW VISUAL LOCATION SELECTORS */}
              <div className="cp-form-group">
                <label className="cp-label cp-label--with-icon">
                  <MapPin size={14} aria-hidden />
                  <span>Building <span className="cp-label__opt">(optional)</span></span>
                </label>
                <div 
                  className={`cp-selector-box ${selectedBuilding ? "has-selection" : ""}`}
                  onClick={() => setIsBuildingModalOpen(true)}
                  tabIndex={0}
                  role="button"
                >
                  {selectedBuilding ? (() => {
                    const spot = studySpots.find(b => String(b.id) === String(selectedBuilding));
                    return spot ? (
                      <div className="cp-selector-content">
                        <div className="cp-selector-image" style={{ backgroundImage: `url(${getHeroImage(spot)})` }}></div>
                        <span className="cp-selector-text">{spot.name}</span>
                        <div className="cp-selector-actions">
                          <div className="cp-selector-edit">Change</div>
                          <button
                            type="button"
                            className="cp-selector-clear"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBuilding("");
                              setSelectedFloor("");
                              setSelectedRoom("");
                              setIsCustomRoom(false);
                              setCustomRoomName("");
                              setRoomStatus("");
                              setLocationOptions([]);
                            }}
                            aria-label="Clear building"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    ) : <span className="cp-selector-placeholder">Select a building...</span>;
                  })() : (
                    <span className="cp-selector-placeholder">Select a building...</span>
                  )}
                </div>
              </div>

              <div className="cp-form-group">
                <label className="cp-label">Room <span className="cp-label__opt">(requires building)</span></label>
                <div 
                  className={`cp-selector-box ${!selectedBuilding ? "disabled" : ""} ${selectedRoom || isCustomRoom ? "has-selection" : ""}`}
                  onClick={() => { if (selectedBuilding) setIsRoomModalOpen(true); }}
                  tabIndex={selectedBuilding ? 0 : -1}
                  role="button"
                >
                  {!selectedBuilding ? (
                    <span className="cp-selector-placeholder">Select a building first...</span>
                  ) : isCustomRoom ? (
                    <div className="cp-selector-content">
                      <div className="cp-selector-icon"><SquarePen size={20} /></div>
                      <span className="cp-selector-text">{customRoomName || "Custom Room"}</span>
                      <div className="cp-selector-actions">
                        <div className="cp-selector-edit">Change</div>
                        <button
                          type="button"
                          className="cp-selector-clear"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedRoom("");
                            setIsCustomRoom(false);
                            setCustomRoomName("");
                            setRoomStatus("");
                          }}
                          aria-label="Clear room"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ) : selectedRoom ? (() => {
                    const opt = locationOptions.find(o => o.roomId === String(selectedRoom));
                    return opt ? (
                      <div className="cp-selector-content">
                        <div className="cp-selector-image" style={{ backgroundImage: `url(${opt.imageUrl || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800'})` }}></div>
                        <span className="cp-selector-text">{opt.label.split(" - ").slice(2).join(" - ")}</span>
                        <div className="cp-selector-actions">
                          <div className="cp-selector-edit">Change</div>
                          <button
                            type="button"
                            className="cp-selector-clear"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRoom("");
                              setRoomStatus("");
                            }}
                            aria-label="Clear room"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    ) : <span className="cp-selector-placeholder">Select your room...</span>;
                  })() : (
                    <span className="cp-selector-placeholder">Select your room...</span>
                  )}
                </div>
              </div>

              {(selectedRoom || isCustomRoom) && (
                <div className="cp-form-group cp-form-group--status-slide">
                  <label className="cp-label">Room status <span className="cp-label__opt">(optional)</span></label>
                  <select
                    className="cp-input"
                    value={roomStatus}
                    onChange={(e) => setRoomStatus(e.target.value)}
                  >
                    <option value="">Status...</option>
                    <option value="Free">Available</option>
                    <option value="Busy">Busy</option>
                    <option value="Class">Class</option>
                  </select>
                </div>
              )}

              {isCustomRoom && (
                <div className="cp-custom-room">
                  <div className="cp-grid-2 cp-grid-2--tight">
                    <div className="cp-form-group">
                      <label className="cp-label">Floor *</label>
                      <select
                        className="cp-input"
                        value={selectedFloor}
                        onChange={(e) => setSelectedFloor(e.target.value)}
                        disabled={!selectedBuilding}
                      >
                        <option value="">Select floor...</option>
                        {availableFloors.map(f => (
                          <option key={f} value={f}>{f === '0' ? 'Basement' : `Floor ${f}`}</option>
                        ))}
                      </select>
                    </div>
                    <div className="cp-form-group">
                      <label className="cp-label">Room name *</label>
                      <input
                        type="text"
                        className="cp-input"
                        value={customRoomName}
                        onChange={(e) => setCustomRoomName(e.target.value)}
                        placeholder="e.g. Wing B"
                      />
                    </div>
                  </div>

                  <div className="cp-form-group">
                      <label className="cp-label">Noise level *</label>
                      <select
                        className="cp-input"
                        value={customRoomNoise}
                        onChange={(e) => setCustomRoomNoise(e.target.value)}
                      >
                        <option value="">Noise level…</option>
                        <option value="quiet">Quiet</option>
                        <option value="moderate">Moderate</option>
                        <option value="loud">Loud</option>
                      </select>
                    </div>

                  <div className="cp-form-group">
                    <label className="cp-label">Tags (comma-separated)</label>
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
                    <div className="cp-amenity-grid">
                      {Object.keys(customAmenities).map(key => (
                        <label key={key} className="cp-check">
                          <input
                            type="checkbox"
                            className="cp-check__input"
                            checked={customAmenities[key]}
                            onChange={(e) => setCustomAmenities({ ...customAmenities, [key]: e.target.checked })}
                          />
                          <span className="cp-check__text">{key.replace('has', '').replace(/([A-Z])/g, ' $1').trim()}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div className="cp-inline-media">
                <ImageUpload
                  images={images}
                  onImagesChange={handleImagesChange}
                  disabled={isLoading}
                />
                {isLoading && uploadProgress > 0 && (
                  <div className="upload-progress-container">
                    <div className="progress-label">
                      Uploading images… {uploadProgress}%
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="cp-form-group">
                <label className="cp-label">
                  {postType === "event"
                    ? "Details *"
                    : postType === "study_group"
                      ? "Description *"
                      : "Message *"}
                </label>
                <textarea
                  className="cp-textarea"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={
                    postType === "event"
                      ? "What should people know? Any links or notes?"
                      : postType === "study_group"
                        ? "Who should join, when you meet, what to bring…"
                        : "Share an update, ask a question, or start a discussion…"
                  }
                />
              </div>
            </section>

            <section className="cp-section" aria-labelledby="cp-sec-anon">
              <div className="cp-section__head">
                <h2 id="cp-sec-anon" className="cp-section__title">Anonymous option</h2>
                <p className="cp-section__hint">Choose whether this post shows your name.</p>
              </div>
              <div className="cp-anonymous-toggle">
                <div className="cp-toggle-container">
                  <div
                    className={`cp-toggle-slider ${isAnonymous ? 'active' : ''}`}
                    onClick={handleAnonymousToggle}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleAnonymousToggle();
                      }
                    }}
                    role="switch"
                    aria-checked={isAnonymous}
                    aria-label="Post anonymously"
                    tabIndex={0}
                  >
                    <div className="cp-toggle-knob" aria-hidden />
                  </div>
                  <span className="cp-toggle-label">Post anonymously</span>
                </div>
                <p className="cp-toggle-hint">
                  {isAnonymous
                    ? "Posting as 'Anonymous User'. This will also update your profile setting."
                    : "Posting with your username. This will also update your profile setting."}
                </p>
              </div>
            </section>

            <footer className="cp-form-footer">

              <div className="cp-actions">
                <button
                  type="submit"
                  className="btn-submit"
                  disabled={isLoading || !content.trim()}
                >
                  {isLoading ? (uploadProgress > 0 ? "Uploading…" : "Posting…") : "Create post"}
                </button>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => navigate("/feed")}
                >
                  Cancel
                </button>
              </div>
            </footer>
          </form>
        </>
      )}
      {showSignInModal && createPortal(
        <SignInModal
          isOpen={showSignInModal}
          onClose={() => setShowSignInModal(false)}
          onSuccess={() => setShowSignInModal(false)}
        />,
        document.body
      )}

      {/* --- BUILDING SELECTION MODAL --- */}
      {isBuildingModalOpen && createPortal(
        <div className="cp-location-modal-overlay cp-fade-in" onClick={() => setIsBuildingModalOpen(false)}>
          <div className="cp-location-modal cp-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="cp-modal-header">
              <h2>Select a Building</h2>
              <div className="cp-modal-actions">
                <button type="button" className={`cp-icon-btn ${buildingViewMode === 'list' ? 'active' : ''}`} onClick={() => setBuildingViewMode('list')} title="List View">
                   <ListIcon size={18} />
                </button>
                <button type="button" className={`cp-icon-btn ${buildingViewMode === 'grid' ? 'active' : ''}`} onClick={() => setBuildingViewMode('grid')} title="Large Grid">
                   <LayoutGrid size={18} />
                </button>
                <button type="button" className={`cp-icon-btn ${buildingViewMode === 'grid-small' ? 'active' : ''}`} onClick={() => setBuildingViewMode('grid-small')} title="Small Grid">
                   <Grid3X3 size={18} />
                </button>
                <button type="button" className="cp-modal-close" onClick={() => setIsBuildingModalOpen(false)} aria-label="Close modal">&times;</button>
              </div>
            </div>
            
            <div className="cp-modal-search">
              <div className="cp-modal-search-inner">
                <Search size={16} className="cp-modal-search-icon" aria-hidden />
                <input 
                  type="text" 
                  placeholder="Search buildings..." 
                  value={modalSearchQuery}
                  onChange={(e) => setModalSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className={`cp-modal-body cp-modal-body--${buildingViewMode}`}>
              {studySpots
                .filter(b => b.name.toLowerCase().includes(modalSearchQuery.toLowerCase()))
                .map(spot => (
                  <div key={spot.id} className="cp-modal-item" onClick={() => {
                    setSelectedBuilding(String(spot.id));
                    setSelectedRoom("");
                    setIsCustomRoom(false);
                    setIsBuildingModalOpen(false);
                    setModalSearchQuery("");
                  }}>
                    <div className="cp-modal-item-img" style={{ backgroundImage: `url(${getHeroImage(spot)})` }}></div>
                    <div className="cp-modal-item-info">
                      <span className="cp-modal-item-name">{spot.name}</span>
                    </div>
                  </div>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* --- ROOM SELECTION MODAL --- */}
      {isRoomModalOpen && createPortal(
        <div className="cp-location-modal-overlay cp-fade-in" onClick={() => setIsRoomModalOpen(false)}>
          <div className="cp-location-modal cp-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="cp-modal-header">
              <h2>Select Room</h2>
              <div className="cp-modal-actions">
                <button type="button" className={`cp-icon-btn ${roomViewMode === 'list' ? 'active' : ''}`} onClick={() => setRoomViewMode('list')} title="List View">
                   <ListIcon size={18} />
                </button>
                <button type="button" className={`cp-icon-btn ${roomViewMode === 'grid' ? 'active' : ''}`} onClick={() => setRoomViewMode('grid')} title="Large Grid">
                   <LayoutGrid size={18} />
                </button>
                <button type="button" className={`cp-icon-btn ${roomViewMode === 'grid-small' ? 'active' : ''}`} onClick={() => setRoomViewMode('grid-small')} title="Small Grid">
                   <Grid3X3 size={18} />
                </button>
                <button type="button" className="cp-modal-close" onClick={() => setIsRoomModalOpen(false)} aria-label="Close modal">&times;</button>
              </div>
            </div>
            
            <div className="cp-modal-search">
              <div className="cp-modal-search-inner">
                <Search size={16} className="cp-modal-search-icon" aria-hidden />
                <input 
                  type="text" 
                  placeholder="Search rooms..." 
                  value={modalSearchQuery}
                  onChange={(e) => setModalSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className={`cp-modal-body cp-modal-body--${roomViewMode}`}>
              {locationOptions
                .filter(opt => opt.spotId === String(selectedBuilding) && opt.label.toLowerCase().includes(modalSearchQuery.toLowerCase()))
                .map(opt => (
                  <div
                    key={opt.roomId}
                    className="cp-modal-item"
                    onClick={() => {
                    setSelectedRoom(String(opt.roomId));
                    setSelectedFloor(String(opt.floorLevel));
                    setIsCustomRoom(false);
                    setIsRoomModalOpen(false);
                    setModalSearchQuery("");
                  }}
                  >
                    <div className="cp-modal-item-img" style={{ backgroundImage: `url(${opt.imageUrl || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800'})` }}></div>
                    <div className="cp-modal-item-info">
                      <span className="cp-modal-item-name">{opt.roomName}</span>
                    </div>
                  </div>
                ))}
              
              <div className="cp-modal-item cp-modal-item--custom" onClick={() => {
                setSelectedRoom("");
                setIsCustomRoom(true);
                setIsRoomModalOpen(false);
                setModalSearchQuery("");
              }}>
                <div className="cp-modal-item-icon"><Plus size={24} /></div>
                <div className="cp-modal-item-info">
                  <span className="cp-modal-item-name">Add Custom Room / Can't find it?</span>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}