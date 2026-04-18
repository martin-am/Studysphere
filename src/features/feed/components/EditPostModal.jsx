import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, MapPin, SquarePen, LayoutGrid, Grid3X3, List as ListIcon, 
  Map as MapIcon, Calendar, Users, MessageSquare, Info, Shield, CheckCircle2,
  Search, Plus
} from "lucide-react";
import { supabase } from "../../../supabaseClient";
import { checkProfanity } from "../../../utils/profanityFilter";
import { updateUserProfile } from "../../../services/userService";
import { compressImage, generateUniqueFilename, revokePreviewUrl } from "../../../utils/imageUtils";
import ImageUpload from "../../../components/ImageUpload";
import AmenityIcon from '../../../features/spots/components/AmenityIcon';
import { useSpots } from "../../../features/spots/context/SpotsContext";
import { getAppClientIdSync } from "../../../services/authService";
import { getHeroImage } from "../../spots/components/SpotHero";
import { feedApi } from "../api/feedApi";
import '../CreatePost.css';

export default function EditPostModal({ isOpen, onClose, post, onPostUpdated }) {
  const { spots: studySpots } = useSpots();
  const clientId = getAppClientIdSync();

  // Basic States
  const [postType, setPostType] = useState(post.post_type || "generic");
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [images, setImages] = useState([]); // { file, preview, id, existingUrl? }
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(post.is_anonymous || false);

  // Event Details
  const [eventDetails, setEventDetails] = useState({
    date: "",
    startTime: "",
    endTime: "",
    location: "",
  });

  // Location States
  const [selectedBuilding, setSelectedBuilding] = useState(post.spot_id ? String(post.spot_id) : "");
  const [selectedFloor, setSelectedFloor] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(post.room_id ? String(post.room_id) : "");
  const [locationOptions, setLocationOptions] = useState([]);
  const [roomStatus, setRoomStatus] = useState("");
  const [availableFloors, setAvailableFloors] = useState([]);
  
  // Selection Modals
  const [isBuildingModalOpen, setIsBuildingModalOpen] = useState(false);
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [modalSearchQuery, setModalSearchQuery] = useState("");
  const [buildingViewMode, setBuildingViewMode] = useState('grid');
  const [roomViewMode, setRoomViewMode] = useState('list');

  // Initialization
  useEffect(() => {
    if (!post || !isOpen) return;

    // Parse text and metadata
    const { cleanText, extractedTitle, extractedEvent, extractedRoomStatus, extractedImages } = parsePostData(post);
    
    setContent(cleanText);
    setTitle(extractedTitle || "");
    setPostType(post.post_type || "generic");
    setIsAnonymous(post.is_anonymous || false);
    setRoomStatus(extractedRoomStatus || "");

    if (extractedEvent) {
      setEventDetails(extractedEvent);
    }

    // Handle Images
    // Combine images from the column and the text tags
    const rawImages = post.images;
    const imagesArray = Array.isArray(rawImages) 
        ? rawImages 
        : (typeof rawImages === 'string' ? rawImages.split(',').map(s => s.trim()).filter(Boolean) : []);

    const allUrls = [...new Set([...imagesArray, ...extractedImages])];
    const initialImages = allUrls.map(url => ({
        id: url,
        preview: url,
        file: null,
        existingUrl: url
    }));
    setImages(initialImages);

    // Fetch room floor if building and room are selected
    if (post.spot_id && post.room_id) {
        fetchRoomDetails(post.room_id);
    }
  }, [post, isOpen]);

  const fetchRoomDetails = async (roomId) => {
    const { data, error } = await supabase
        .from('rooms')
        .select('floor_level')
        .eq('room_id', roomId)
        .maybeSingle();
    
    if (data) {
        setSelectedFloor(String(data.floor_level));
    }
  };

  const parsePostData = (post) => {
    let cleanText = post.text || "";
    let extractedTitle = "";
    let extractedEvent = null;
    let extractedRoomStatus = "";
    let extractedImages = [];

    // Extract and Remove Image blocks from text if they exist
    const imageTagRegex = /\[Images:\s*(.*?)\]/gi;
    let imgMatch;
    while ((imgMatch = imageTagRegex.exec(cleanText)) !== null) {
        const urls = imgMatch[1].split(',').map(s => s.trim()).filter(Boolean);
        extractedImages.push(...urls);
    }
    cleanText = cleanText.replace(imageTagRegex, '').trim();

    // 1. Remove status prefixes line by line
    // Format: "**Available** **Building - Room is Available**"
    // or:     "**Busy** **Building - Room is Busy**"
    // This is always at the very beginning, followed by two newlines
    const statusLineRegex = /^\s*\*\*(Available|Busy|Class)\*\*\s+\*\*.*?is\s+(Available|Busy|Class)\*\*\s*\n\n/i;
    const statusMatch = cleanText.match(statusLineRegex);
    if (statusMatch) {
        extractedRoomStatus = statusMatch[1] === 'Available' ? 'Free' : statusMatch[1];
        cleanText = cleanText.replace(statusLineRegex, '');
    } else {
        // Fallback: try single-asterisk or mixed format
        const statusFallback = /^\s*\*\*(Available|Busy|Class)\*\*[^\n]*\n\n/i;
        const fallbackMatch = cleanText.match(statusFallback);
        if (fallbackMatch) {
            extractedRoomStatus = fallbackMatch[1] === 'Available' ? 'Free' : fallbackMatch[1];
            cleanText = cleanText.replace(statusFallback, '');
        }
    }

    // 2. Extract Event data if needed
    if (post.post_type === 'event') {
        const titleMatch = cleanText.match(/EVENT:\s*(.+)/i);
        extractedTitle = titleMatch ? titleMatch[1].trim() : "";
        
        const startMatch = cleanText.match(/Start:\s*(\d{4}-\d{2}-\d{2})\s+at\s+(\d{1,2}:\d{2})/i);
        const endMatch = cleanText.match(/End:\s*(.+)/i);
        const locationMatch = cleanText.match(/Location:\s*(.+)/i);

        extractedEvent = {
            date: startMatch ? startMatch[1] : "",
            startTime: startMatch ? startMatch[2] : "",
            endTime: endMatch && endMatch[1] !== 'TBD' ? endMatch[1].trim() : "",
            location: locationMatch && locationMatch[1] !== 'TBD' ? locationMatch[1].trim() : "",
        };

        // Clean up text
        cleanText = cleanText
            .replace(/EVENT:\s*.+/i, '')
            .replace(/Start:\s*.+/i, '')
            .replace(/End:\s*.+/i, '')
            .replace(/Location:\s*.+/i, '')
            .trim();
    } else {
        // 3. Generic title extraction (**Title**\n\n)
        // Only if it's at the very start
        const titleMatch = cleanText.match(/^\*\*(.*?)\*\*\s*\n\n/);
        if (titleMatch) {
            extractedTitle = titleMatch[1];
            cleanText = cleanText.replace(/^\*\*(.*?)\*\*\s*\n\n/, '');
        }
    }

    return { cleanText, extractedTitle, extractedEvent, extractedRoomStatus, extractedImages };
  };

  // Floor Logic (sync with selected building)
  useEffect(() => {
    if (selectedBuilding) {
        const fetchFloors = async () => {
            const { data } = await supabase
                .from('spots')
                .select('total_floors, has_basement')
                .eq('spot_id', selectedBuilding)
                .maybeSingle();

            if (data) {
                const total = data.total_floors || 1;
                const floors = Array.from({ length: total }, (_, i) => (i + 1).toString());
                if (data.has_basement) floors.unshift('0');
                setAvailableFloors(floors);
            }
        };
        fetchFloors();
    }
  }, [selectedBuilding]);

  // Location Options Logic
  useEffect(() => {
    const fetchLocationOptions = async () => {
      const { data } = await supabase
        .from("rooms")
        .select("room_id, spot_id, floor_level, name, image_url")
        .order("name", { ascending: true })
        .limit(1000);

      if (data && studySpots.length > 0) {
        const options = data.map(room => {
            const building = studySpots.find(b => b.id === Number(room.spot_id));
            if (!building) return null;
            return {
                roomId: String(room.room_id),
                spotId: String(room.spot_id),
                floorLevel: String(room.floor_level),
                label: `${building.name} - ${room.floor_level === "0" ? "Basement" : "Floor " + room.floor_level} - ${room.name}`,
                roomName: room.name,
                buildingName: building.name,
                imageUrl: room.image_url
            };
        }).filter(Boolean);
        setLocationOptions(options);
      }
    };
    if (isOpen) fetchLocationOptions();
  }, [isOpen, studySpots]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && images.length === 0) {
      setError("Please add some text or an image.");
      return;
    }

    setIsLoading(true);
    setError("");
    setUploadProgress(0);

    try {
      let finalContent = content;
      if (postType === "event") {
        finalContent = `EVENT: ${title}\n\nStart: ${eventDetails.date} at ${eventDetails.startTime}\nEnd: ${eventDetails.endTime || "TBD"}\nLocation: ${eventDetails.location || "TBD"}\n\n${content}`;
      } else if (postType === "generic" && title.trim()) {
        finalContent = `**${title.trim()}**\n\n${content}`;
      }

      // Room status and building tag
      if (selectedBuilding && selectedRoom && roomStatus) {
        const building = studySpots.find(b => b.id === Number(selectedBuilding));
        const room = locationOptions.find(opt => opt.roomId === selectedRoom);
        if (building && room) {
            const statusLabel = roomStatus === 'Free' ? 'Available' : roomStatus;
            const statusText = roomStatus === 'Free' ? '**Available**' : (roomStatus === 'Busy' ? '**Busy**' : '**Class**');
            finalContent = `${statusText} **${building.name} - ${room.roomName} is ${statusLabel}**\n\n${finalContent}`;
        }
      }

      // Handle Image Uploads for NEW images
      let updatedImageUrls = [];
      for (const img of images) {
          if (img.existingUrl) {
              updatedImageUrls.push(img.existingUrl);
          } else if (img.file) {
              const compressedBlob = await compressImage(img.file);
              const filename = generateUniqueFilename(img.file.name);
              const { data: uploadData, error: uploadError } = await supabase.storage
                  .from('post_images')
                  .upload(`posts/${filename}`, compressedBlob);
              
              if (uploadError) throw uploadError;
              const { data: urlData } = supabase.storage.from('post_images').getPublicUrl(`posts/${filename}`);
              updatedImageUrls.push(urlData.publicUrl);
          }
      }

      // Update Database
      await feedApi.updatePost({
        postId: post.id,
        clientId,
        userId: post.user_id,
        text: finalContent,
        post_type: postType,
        spot_id: selectedBuilding ? Number(selectedBuilding) : null,
        room_id: selectedRoom ? Number(selectedRoom) : null,
        images: updatedImageUrls,
        is_anonymous: isAnonymous
      });

      // Update room status if changed
      if (selectedRoom && roomStatus) {
        await supabase.from('rooms').update({
            current_status: roomStatus,
            last_status_update: new Date().toISOString()
        }).eq('room_id', selectedRoom);
      }

      onPostUpdated();
      onClose();
    } catch (err) {
      console.error("Update error:", err);
      setError(err.message || "Failed to update post.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <AnimatePresence>
      <motion.div 
        className="cp-modal-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{ zIndex: 4000 }}
      >
        <motion.div 
          className="cp-modal-container cp-form-sheet"
          initial={{ y: 50, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 50, opacity: 0, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="cp-modal-header">
            <div>
              <h2 className="cp-modal-title">Edit Post</h2>
              <p className="cp-modal-subtitle">Update your post details below.</p>
            </div>
            <button className="cp-close-btn" onClick={onClose}><X size={24} /></button>
          </div>

          <div className="cp-modal-body">
            {error && <div className="cp-error">{error}</div>}

            <nav className="cp-tabs" style={{ marginBottom: '24px' }}>
              {[
                { id: "generic", label: "Post", iconType: "chat" },
                { id: "event", label: "Event", iconType: "event" },
              ].map((type) => (
                <button
                  key={type.id}
                  type="button"
                  className={`cp-tab ${postType === type.id ? "cp-tab--active" : ""}`}
                  onClick={() => setPostType(type.id)}
                >
                  <AmenityIcon type={type.iconType} size={18} />
                  <span>{type.label}</span>
                </button>
              ))}
            </nav>

            <form onSubmit={handleSubmit} className="cp-form">
              {/* Event Section (if applicable) */}
              {postType === "event" && (
                <section className="cp-section">
                  <div className="cp-section__head">
                    <h2 className="cp-section__title">When & where</h2>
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
                      <input type="date" className="cp-input" value={eventDetails.date} onChange={e => setEventDetails({...eventDetails, date: e.target.value})} />
                    </div>
                    <div className="cp-form-group">
                      <label className="cp-label">Start Time *</label>
                      <input type="time" className="cp-input" value={eventDetails.startTime} onChange={e => setEventDetails({...eventDetails, startTime: e.target.value})} />
                    </div>
                  </div>
                  <div className="cp-grid-2">
                    <div className="cp-form-group">
                      <label className="cp-label">End Time</label>
                      <input type="time" className="cp-input" value={eventDetails.endTime} onChange={e => setEventDetails({...eventDetails, endTime: e.target.value})} />
                    </div>
                    <div className="cp-form-group">
                      <label className="cp-label">Location</label>
                      <input type="text" className="cp-input" value={eventDetails.location} onChange={e => setEventDetails({...eventDetails, location: e.target.value})} placeholder="e.g. HBL Room 120" />
                    </div>
                  </div>
                </section>
              )}

              {/* Your Post Section (Main) */}
              <section className="cp-section">
                <div className="cp-section__head">
                  <h2 className="cp-section__title">
                    {postType === "event" ? "Description" : "Your post"}
                  </h2>
                  <p className="cp-section__hint">
                    {postType === "event" 
                      ? "This text appears on the feed with your event info." 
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

                {/* Building Selection */}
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
                          <div className="cp-selector-edit">Change</div>
                        </div>
                      ) : <span className="cp-selector-placeholder">Select a building...</span>;
                    })() : (
                      <span className="cp-selector-placeholder">Select a building...</span>
                    )}
                  </div>
                </div>

                {/* Room Selection */}
                <div className="cp-form-group">
                  <label className="cp-label">Room <span className="cp-label__opt">(requires building)</span></label>
                  <div 
                    className={`cp-selector-box ${!selectedBuilding ? "disabled" : ""} ${selectedRoom ? "has-selection" : ""}`}
                    onClick={() => { if (selectedBuilding) setIsRoomModalOpen(true); }}
                    tabIndex={selectedBuilding ? 0 : -1}
                    role="button"
                  >
                    {!selectedBuilding ? (
                      <span className="cp-selector-placeholder">Select a building first...</span>
                    ) : selectedRoom ? (() => {
                      const opt = locationOptions.find(o => o.roomId === String(selectedRoom));
                      return opt ? (
                        <div className="cp-selector-content">
                          <div className="cp-selector-image" style={{ backgroundImage: `url(${opt.imageUrl || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800'})` }}></div>
                          <span className="cp-selector-text">{opt.roomName}</span>
                          <div className="cp-selector-edit">Change</div>
                        </div>
                      ) : <span className="cp-selector-placeholder">Select your room...</span>;
                    })() : (
                      <span className="cp-selector-placeholder">Select your room...</span>
                    )}
                  </div>
                </div>

                {/* Status Selector */}
                {selectedRoom && (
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

                {/* Photos */}
                <div className="cp-inline-media" style={{ marginTop: '16px' }}>
                  <ImageUpload 
                    images={images} 
                    onImagesChange={setImages} 
                    disabled={isLoading} 
                  />
                  {isLoading && uploadProgress > 0 && (
                    <div className="upload-progress-container">
                      <div className="progress-label">Uploading images… {uploadProgress}%</div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
                      </div>
                    </div>
                  )}
                </div>

                {/* Message */}
                <div className="cp-form-group" style={{ marginTop: '20px' }}>
                  <label className="cp-label">
                    {postType === "event" ? "Details *" : "Message *"}
                  </label>
                  <textarea 
                    className="cp-textarea" 
                    value={content} 
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={postType === "event" ? "What should people know?" : "Share an update, ask a question, or start a discussion..."}
                    rows={4}
                  />
                </div>
              </section>

              {/* Anonymous Section */}
              <section className="cp-section" aria-labelledby="cp-sec-anon">
                <div className="cp-section__head">
                  <h2 id="cp-sec-anon" className="cp-section__title">Anonymous option</h2>
                  <p className="cp-section__hint">Choose whether this post shows your name.</p>
                </div>
                <div className="cp-anonymous-toggle">
                  <div className="cp-toggle-container">
                    <div 
                      className={`cp-toggle-slider ${isAnonymous ? 'active' : ''}`}
                      onClick={() => setIsAnonymous(!isAnonymous)}
                    >
                      <div className="cp-toggle-knob" />
                    </div>
                    <div className="cp-toggle-text-wrap">
                      <span className="cp-toggle-label">{isAnonymous ? "Post anonymously" : "Post with your username"}</span>
                      <p className="cp-toggle-hint">
                        {isAnonymous ? "Hiding your identity from the feed." : "Posting with your username. This will also update your profile setting."}
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            </form>
          </div>

          <div className="cp-modal-footer">
            <button className="cp-cancel-btn" onClick={onClose} disabled={isLoading}>Cancel</button>
            <button className="cp-submit-btn" onClick={handleSubmit} disabled={isLoading}>
                {isLoading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </motion.div>

        {/* Building Selection Modal */}
        {isBuildingModalOpen && createPortal(
          <div className="cp-location-modal-overlay cp-fade-in" onClick={() => setIsBuildingModalOpen(false)} style={{ zIndex: 5000 }}>
            <div className="cp-location-modal cp-slide-up" onClick={(e) => e.stopPropagation()}>
              <div className="cp-modal-header">
                <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Select Building</h2>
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
                  <button type="button" className="cp-modal-close" onClick={() => setIsBuildingModalOpen(false)}>&times;</button>
                </div>
              </div>
              
              <div className="cp-modal-search">
                <div className="cp-modal-search-inner">
                  <Search size={16} className="cp-modal-search-icon" />
                  <input 
                    placeholder="Search buildings..." 
                    value={modalSearchQuery} 
                    onChange={e => setModalSearchQuery(e.target.value)} 
                  />
                </div>
              </div>

              <div className={`cp-modal-body cp-modal-body--${buildingViewMode}`}>
                {studySpots
                  .filter(s => s.name.toLowerCase().includes(modalSearchQuery.toLowerCase()))
                  .map(spot => (
                    <div key={spot.id} className={`cp-modal-item ${selectedBuilding === String(spot.id) ? 'active' : ''}`} onClick={() => {
                        setSelectedBuilding(String(spot.id));
                        setSelectedRoom("");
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

        {/* Room Selection Modal */}
        {isRoomModalOpen && createPortal(
          <div className="cp-location-modal-overlay cp-fade-in" onClick={() => setIsRoomModalOpen(false)} style={{ zIndex: 5000 }}>
            <div className="cp-location-modal cp-slide-up" onClick={(e) => e.stopPropagation()}>
              <div className="cp-modal-header">
                <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Select Room</h2>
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
                  <button type="button" className="cp-modal-close" onClick={() => setIsRoomModalOpen(false)}>&times;</button>
                </div>
              </div>
              
              <div className="cp-modal-search">
                <div className="cp-modal-search-inner">
                  <Search size={16} className="cp-modal-search-icon" />
                  <input 
                    placeholder="Search rooms..." 
                    value={modalSearchQuery} 
                    onChange={e => setModalSearchQuery(e.target.value)} 
                  />
                </div>
              </div>

              <div className={`cp-modal-body cp-modal-body--${roomViewMode}`}>
                {locationOptions
                  .filter(opt => opt.spotId === selectedBuilding && opt.roomName.toLowerCase().includes(modalSearchQuery.toLowerCase()))
                  .map(room => (
                    <div key={room.roomId} className={`cp-modal-item ${selectedRoom === room.roomId ? 'active' : ''}`} onClick={() => {
                        setSelectedRoom(room.roomId);
                        setIsRoomModalOpen(false);
                        setModalSearchQuery("");
                      }}>
                      <div className="cp-modal-item-img" style={{ backgroundImage: `url(${room.imageUrl || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800'})` }}></div>
                      <div className="cp-modal-item-info">
                        <span className="cp-modal-item-name">{room.roomName}</span>
                      </div>
                    </div>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
