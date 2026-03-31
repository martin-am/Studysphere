// src/features/groups/utils/displayNames.js

/**
 * Returns the best available display name for a user based on their profile.
 * Prioritizes username, then first_name + last_name, then falls back to a default.
 * 
 * @param {Object} profile - The user profile object from Supabase.
 * @param {string} fallback - The fallback name (e.g. userId or 'Unknown').
 * @returns {string} The display name.
 */
export function getGroupDisplayName(profile, fallback = 'Member') {
    if (!profile) return fallback;
    
    // 1. Prefer display_name if available (from Halil's new schema)
    if (profile.display_name && profile.display_name.trim() !== '') {
        return profile.display_name;
    }

    // 2. Prefer username if available
    if (profile.username && profile.username.trim() !== '') {
        return profile.username;
    }
    
    // 3. Fall back to first name + last name
    if (profile.first_name || profile.last_name) {
        const first = profile.first_name ? profile.first_name.trim() : '';
        const last = profile.last_name ? profile.last_name.trim() : '';
        const full = `${first} ${last}`.trim();
        if (full) return full;
    }
    
    // 4. Worst case fallback
    return fallback;
}

/**
 * Returns a 1-2 character initials string based on a given name.
 * 
 * @param {string} name - The display name string.
 * @returns {string} The initials string.
 */
export function getInitialsFromName(name) {
    if (!name || typeof name !== 'string') return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
}
