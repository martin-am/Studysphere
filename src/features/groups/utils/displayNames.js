const ANON_ADJECTIVES = [
  "Curious",
  "Calm",
  "Bright",
  "Steady",
  "Swift",
  "Quiet",
  "Nimble",
  "Clever",
  "Kind",
  "Focused",
  "Bold",
  "Wise",
];

const ANON_NOUNS = [
  "Husky",
  "Scholar",
  "Navigator",
  "Comet",
  "Pioneer",
  "Atlas",
  "Fox",
  "Falcon",
  "Otter",
  "Lynx",
  "Maple",
  "Beacon",
];

function hashSeed(seed = "") {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getFunAnonymousName(seed = "anon") {
  const hash = hashSeed(String(seed));
  const adjective = ANON_ADJECTIVES[hash % ANON_ADJECTIVES.length];
  const noun = ANON_NOUNS[Math.floor(hash / ANON_ADJECTIVES.length) % ANON_NOUNS.length];
  return `${adjective} ${noun}`;
}

export function getGroupDisplayName(profile, userId) {
  if (!profile) return getFunAnonymousName(userId || "anon");
  if (profile.is_anonymous) return getFunAnonymousName(userId || profile.user_id || "anon");
  if (profile.display_name && profile.display_name.trim()) return profile.display_name.trim();
  return getFunAnonymousName(userId || profile.user_id || "anon");
}

export function getInitialsFromName(name) {
  if (!name || !name.trim()) return "??";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || "").join("") || "??";
}
