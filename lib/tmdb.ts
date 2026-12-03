// Server-only TMDB client — the catalog layer streaming clones sit on.
// Real titles, posters, ratings, cast and IMDb ids. Playback is delegated to
// lib/stream.ts resolvers.

const BASE = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";

const KEY = (process.env.TMDB_API_KEY || "").trim();
const TOKEN = (process.env.TMDB_ACCESS_TOKEN || "").trim();

export const tmdbConfigured = Boolean(KEY || TOKEN);

type Params = Record<string, string | number | boolean | undefined>;

function build(path: string, params: Params = {}) {
  const u = new URL(BASE + path);
  if (KEY) u.searchParams.set("api_key", KEY);
  u.searchParams.set("language", "en-US");
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== false) u.searchParams.set(k, String(v));
  }
  return u.toString();
}

async function get<T = any>(path: string, params: Params = {}, revalidate = 3600): Promise<T> {
  if (!tmdbConfigured) throw new Error("NO_TMDB");
  const res = await fetch(build(path, params), {
    headers: TOKEN
      ? { Authorization: `Bearer ${TOKEN}`, accept: "application/json" }
      : { accept: "application/json" },
    next: { revalidate },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  return res.json();
}

export const img = {
  poster: (p?: string | null) => (p ? `${IMG}/w500${p}` : undefined),
  backdrop: (p?: string | null) => (p ? `${IMG}/w1280${p}` : undefined),
  profile: (p?: string | null) => (p ? `${IMG}/w185${p}` : undefined),
};

export const MOVIE_GENRES: Record<string, number> = {
  action: 28, adventure: 12, animation: 16, comedy: 35, crime: 80, documentary: 99,
  drama: 18, family: 10751, fantasy: 14, history: 36, horror: 27, music: 10402,
  mystery: 9648, romance: 10749, scifi: 878, thriller: 53, war: 10752, western: 37,
};

export const TV_GENRES: Record<string, number> = {
  action: 10759, animation: 16, comedy: 35, crime: 80, documentary: 99, drama: 18,
  family: 10751, kids: 10762, mystery: 9648, reality: 10764, scifi: 10765,
  soap: 10766, talk: 10767, war: 10768, western: 37,
};

export const discoverMovies = (page: number, genre?: number) =>
  get("/discover/movie", {
    sort_by: "popularity.desc",
    page,
    "vote_count.gte": 40,
    include_adult: false,
    with_genres: genre,
  });

export const searchMovies = (q: string, page: number) =>
  get("/search/movie", { query: q, page, include_adult: false });

export const movieDetails = (id: string) =>
  get(`/movie/${id}`, { append_to_response: "external_ids,credits,videos" });

export const discoverTv = (page: number, genre?: number) =>
  get("/discover/tv", {
    sort_by: "popularity.desc",
    page,
    "vote_count.gte": 40,
    include_adult: false,
    with_genres: genre,
  });

export const searchTv = (q: string, page: number) =>
  get("/search/tv", { query: q, page, include_adult: false });

export const tvDetails = (id: string) =>
  get(`/tv/${id}`, { append_to_response: "external_ids,aggregate_credits,videos" });

export const seasonDetails = (id: string, season: number) =>
  get(`/tv/${id}/season/${season}`);
