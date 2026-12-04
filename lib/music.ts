// Shared music catalog + helpers. Pure module: safe on client and server.

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  thumbnail: string;
  duration: number;
  durationText: string;
  views: string;
}

export interface Playlist {
  id: string;
  name: string;
  createdAt: number;
  tracks: MusicTrack[];
}

export interface EditorialPlaylist {
  slug: string;
  name: string;
  description: string;
  gradient: string;
  seeds: string[];
}

export interface Genre {
  slug: string;
  name: string;
  gradient: string;
  seeds: string[];
}

const g = (a: string, b: string) => `linear-gradient(135deg, ${a}, ${b})`;

export const GENRES: Genre[] = [
  { slug: "pop", name: "Pop", gradient: g("#ff9ad5", "#7c5cff"), seeds: ["pop hits 2026", "top pop songs", "pop anthems"] },
  { slug: "hip-hop", name: "Hip-Hop", gradient: g("#ffb86b", "#ff5f6d"), seeds: ["hip hop hits", "rap bangers 2026", "trap playlist"] },
  { slug: "rock", name: "Rock", gradient: g("#ff6b6b", "#3d1f1f"), seeds: ["rock classics", "modern rock hits", "alt rock"] },
  { slug: "electronic", name: "Electronic", gradient: g("#7cffb2", "#2b6cff"), seeds: ["electronic music mix", "melodic techno", "edm drops"] },
  { slug: "rnb", name: "R&B", gradient: g("#c084fc", "#5b21b6"), seeds: ["rnb chill", "smooth rnb songs", "neo soul"] },
  { slug: "jazz", name: "Jazz", gradient: g("#f0c27b", "#4b1248"), seeds: ["jazz café", "smooth jazz saxophone", "bebop standards"] },
  { slug: "classical", name: "Classical", gradient: g("#dbe7ff", "#4a5b8c"), seeds: ["classical piano", "beethoven symphony", "baroque strings"] },
  { slug: "lofi", name: "Lo-Fi", gradient: g("#9ef0c4", "#4b6b8a"), seeds: ["lofi beats to study", "lofi hip hop mix", "chill lofi"] },
  { slug: "indie", name: "Indie", gradient: g("#ffd6a5", "#8a6d5c"), seeds: ["indie folk", "indie rock gems", "bedroom pop"] },
  { slug: "metal", name: "Metal", gradient: g("#94a3b8", "#111827"), seeds: ["metal riffs", "modern metal", "thrash metal classics"] },
  { slug: "country", name: "Country", gradient: g("#f7b267", "#8b5e34"), seeds: ["country hits", "outlaw country", "country road songs"] },
  { slug: "latin", name: "Latin", gradient: g("#ff8a5b", "#c9184a"), seeds: ["latin party hits", "reggaeton 2026", "bachata"] },
  { slug: "kpop", name: "K-Pop", gradient: g("#a5b4fc", "#f472b6"), seeds: ["kpop hits", "kpop dance practice", "k r&b"] },
  { slug: "ambient", name: "Ambient", gradient: g("#a7f3d0", "#334155"), seeds: ["ambient drone", "ambient study music", "deep space ambient"] },
  { slug: "house", name: "House", gradient: g("#67e8f9", "#4338ca"), seeds: ["deep house mix", "tech house set", "afro house"] },
  { slug: "afrobeats", name: "Afrobeats", gradient: g("#fde047", "#16a34a"), seeds: ["afrobeats hits", "amapiano mix", "afro fusion"] },
];

export const EDITORIAL: EditorialPlaylist[] = [
  { slug: "liquid-glass", name: "Liquid Glass", description: "Translucent ambient and downtempo for soft-focus evenings.", gradient: g("#9ef0c4", "#7cc7ff"), seeds: ["ambient electronic", "downtempo chill", "dreamy synth"] },
  { slug: "late-night-drive", name: "Late Night Drive", description: "Neon synthwave for empty motorways at 2am.", gradient: g("#7c5cff", "#ff4d94"), seeds: ["synthwave night drive", "retrowave mix", "dark synth"] },
  { slug: "focus-flow", name: "Focus Flow", description: "Beatless and beat-light loops that keep you in the chair.", gradient: g("#67e8f9", "#4338ca"), seeds: ["lofi study beats", "focus instrumental", "binaural study"] },
  { slug: "golden-hour", name: "Golden Hour", description: "Warm indie for the last light of the day.", gradient: g("#ffd6a5", "#ff7a59"), seeds: ["indie sunset playlist", "warm acoustic", "dreamy indie"] },
  { slug: "bass-cathedral", name: "Bass Cathedral", description: "Rolling low-end, big rooms, no vocals needed.", gradient: g("#22d3ee", "#1e1b4b"), seeds: ["deep house mix", "progressive house", "melodic techno"] },
  { slug: "soft-launch", name: "Soft Launch", description: "Velvet R&B for quiet confidence.", gradient: g("#c084fc", "#4c1d95"), seeds: ["smooth rnb", "neo soul chill", "late night rnb"] },
  { slug: "gym-rat", name: "Gym Rat", description: "Phonk, hard trap and things that go bang.", gradient: g("#f87171", "#111827"), seeds: ["phonk workout", "hard trap", "gym motivation music"] },
  { slug: "coffee-shop-jazz", name: "Coffee Shop Jazz", description: "Brushed drums and upright bass, one flat white please.", gradient: g("#f0c27b", "#3b2314"), seeds: ["jazz café", "smooth jazz trio", "bossa nova"] },
  { slug: "rainy-window", name: "Rainy Window", description: "Piano, tape hiss and the sound of weather.", gradient: g("#93c5fd", "#334155"), seeds: ["rainy day piano", "sad piano instrumental", "rain ambience music"] },
  { slug: "headphones-on", name: "Headphones On", description: "Big production, wider stereo, louder than it should be.", gradient: g("#f472b6", "#312e81"), seeds: ["best produced pop", "hyperpop", "future bass"] },
  { slug: "top-of-the-pops", name: "Top of the Pops", description: "Whatever the charts are arguing about this week.", gradient: g("#fda4af", "#7c3aed"), seeds: ["top hits this week", "billboard hot 100", "viral songs"] },
  { slug: "strings-attached", name: "Strings Attached", description: "Orchestral swells and film-score drama.", gradient: g("#e0e7ff", "#1e293b"), seeds: ["epic orchestral", "cinematic score", "cello solo"] },
];

const NOISE: RegExp[] = [
  /[([][^)\]]*(official|lyrics?|audio|visuali[sz]er|hd|hq|4k|mv|m\/v|video|remaster(ed)?|explicit)[^)\]]*[)\]]/gi,
  /\s*[|•]\s*(official|lyrics?|audio|visuali[sz]er).*$/i,
  /\s*-\s*topic$/i,
  /\s*\bvevo\b$/i,
  /\s*\[[^\]]*\]/g,
];

export function cleanText(raw: string): string {
  let out = raw;
  for (const re of NOISE) out = out.replace(re, " ");
  return out.replace(/\s{2,}/g, " ").replace(/^[\s\-–—|•]+|[\s\-–—|•]+$/g, "").trim();
}

// "Artist - Song" wins; otherwise fall back to the uploader.
export function splitTitle(raw: string, channel: string): { title: string; artist: string } {
  const stripped = raw.replace(/[([][^)\]]*(official|lyrics?|audio|visuali[sz]er|hd|4k|m\/v)[^)\]]*[)\]]/gi, "");
  const dash = stripped.match(/^(.{1,80}?)\s+[-–—]\s+(.+)$/);
  if (dash) {
    const artist = cleanText(dash[1]);
    const title = cleanText(dash[2]);
    if (artist && title) return { title, artist };
  }
  const artist = cleanText(channel.replace(/\s*-\s*topic$/i, "").replace(/\s*vevo$/i, "")) || "Unknown artist";
  return { title: cleanText(stripped) || cleanText(raw) || "Untitled", artist };
}

export function parseDuration(text?: string): number {
  if (!text) return 0;
  const parts = text.split(":").map((n) => parseInt(n, 10));
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function totalTime(tracks: MusicTrack[]): string {
  const sec = tracks.reduce((acc, t) => acc + (t.duration || 0), 0);
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h > 0 ? `${h} hr ${m} min` : `${m} min`;
}

export const greeting = (): string => {
  const h = new Date().getHours();
  if (h < 5) return "Still up";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
};
