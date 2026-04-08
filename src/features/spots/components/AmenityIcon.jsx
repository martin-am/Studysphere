export default function AmenityIcon({ type, className, style, size = 24 }) {
    const iconStyle = {
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        ...style
    };

    switch (type) {
        // --- Existing from FloorBusyness ---
        case 'outlets': // Plug
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 7.76l2.83-2.83M2 12h20" strokeOpacity="0" />
                    <path d="M6 7v6a5 5 0 0 0 5 5h2a5 5 0 0 0 5-5V7M9 3v4M15 3v4" />
                </svg>
            );
        case 'view': // Sun/Window
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="5" />
                    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                </svg>
            );
        case 'computers': // Monitor
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                    <line x1="8" y1="21" x2="16" y2="21" />
                    <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
            );
        case 'whiteboards': // Pen/Edit
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
            );
        case 'food': // Coffee Cup
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                    <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                    <line x1="6" y1="1" x2="6" y2="4" />
                    <line x1="10" y1="1" x2="10" y2="4" />
                    <line x1="14" y1="1" x2="14" y2="4" />
                </svg>
            );
        case 'printers': // Printer
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <polyline points="6 9 6 2 18 2 18 9" />
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                    <rect x="6" y="14" width="12" height="8" />
                </svg>
            );
        case 'archives': // Book
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
            );
        case 'labs': // Beaker
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2" />
                    <line x1="8.5" y1="2" x2="15.5" y2="2" />
                    <line x1="10" y1="14" x2="14" y2="14" />
                </svg>
            );
        case 'help_desk': // Info
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
            );

        // --- New Icons for Replacements ---
        case 'wifi': // Wifi
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                    <path d="M1.42 9a16 16 0 0 1 21.16 0" />
                    <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                    <line x1="12" y1="20" x2="12.01" y2="20" />
                </svg>
            );
        case 'noise': // Volume / Speaker
        case 'isQuiet':
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
            );
        case 'quiet_area':
        case 'silence':
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M12 2a10 10 0 1 0 10 10" />
                    <line x1="9" y1="15" x2="15" y2="9" />
                </svg>
            );
        case 'temperature': // Thermometer
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
                </svg>
            );
        case 'bathroom': // User / Restroom
        case 'restrooms':
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <circle cx="12" cy="5" r="1" />
                    <path d="M9 20v-5h6v5a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z" />
                    <path d="M15 9l-1-2h-4l-1 2" />
                    <path d="M7 21h10" />
                </svg>
            );
        case 'lighting': // Lightbulb
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M9 18h6" />
                    <path d="M10 22h4" />
                    <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 9.5 6 4.65 4.65 0 0 0 8 11.5c0 1.63.88 2.55 1.71 3.4 1 1.09 1.19 1.83 1.29 3.1" />
                </svg>
            );
        case 'occupancy': // Users
        case 'capacity':
        case 'study_group':
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
            );

        case 'chat': // Message / Generic Post
        case 'generic':
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
            );

        case 'calendar': // Event
        case 'event':
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
            );

        case 'lock': // Auth
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
            );

        case 'back': // Arrow Left
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                </svg>
            );

        case 'map_pin': // Map Marker
        case 'location':
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                </svg>
            );

        case 'heart': // Favorites
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
            );

        default: // Star fallback in case
            return (
                <svg style={iconStyle} className={className} viewBox="0 0 24 24">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
            );
    }
}
