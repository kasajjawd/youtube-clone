// Pirate-style embed providers used by common movie/TV clones.
// Prefer IMDb ids (tt…) or TMDB numeric ids. YouTube video ids stay on the YT path.

export type StreamKind = "movie" | "tv";

export interface StreamTarget {
  kind: StreamKind;
  /** IMDb id like tt0133093 */
  imdb?: string | null;
  /** TMDB numeric id as string */
  tmdb?: string | null;
  season?: number | null;
  episode?: number | null;
  /** Fallback title for providers that accept a query (rare) */
  title?: string | null;
}

export interface StreamProvider {
  id: string;
  label: string;
  /** Build embed URL or null if this target can't be served */
  url: (t: StreamTarget) => string | null;
}

function cleanImdb(id?: string | null): string | null {
  if (!id) return null;
  const m = String(id).trim().match(/^(tt)?(\d{5,10})$/i);
  if (!m) return null;
  return `tt${m[2]}`;
}

function cleanTmdb(id?: string | null): string | null {
  if (!id) return null;
  const n = String(id).trim();
  return /^\d{1,10}$/.test(n) ? n : null;
}

function se(t: StreamTarget) {
  const s = t.season != null && t.season > 0 ? t.season : 1;
  const e = t.episode != null && t.episode > 0 ? t.episode : 1;
  return { s, e };
}

/** Primary providers — order is the default try list */
export const STREAM_PROVIDERS: StreamProvider[] = [
  {
    id: "vidsrc",
    label: "Vidsrc",
    url: (t) => {
      const imdb = cleanImdb(t.imdb);
      const tmdb = cleanTmdb(t.tmdb);
      if (t.kind === "movie") {
        if (imdb) return `https://vidsrc.to/embed/movie/${imdb}`;
        if (tmdb) return `https://vidsrc.to/embed/movie/${tmdb}`;
        return null;
      }
      const { s, e } = se(t);
      if (imdb) return `https://vidsrc.to/embed/tv/${imdb}/${s}/${e}`;
      if (tmdb) return `https://vidsrc.to/embed/tv/${tmdb}/${s}/${e}`;
      return null;
    },
  },
  {
    id: "vidsrcme",
    label: "Vidsrc.me",
    url: (t) => {
      const imdb = cleanImdb(t.imdb);
      const tmdb = cleanTmdb(t.tmdb);
      if (t.kind === "movie") {
        if (imdb) return `https://vidsrc.me/embed/movie?imdb=${imdb}`;
        if (tmdb) return `https://vidsrc.me/embed/movie?tmdb=${tmdb}`;
        return null;
      }
      const { s, e } = se(t);
      if (imdb) return `https://vidsrc.me/embed/tv?imdb=${imdb}&season=${s}&episode=${e}`;
      if (tmdb) return `https://vidsrc.me/embed/tv?tmdb=${tmdb}&season=${s}&episode=${e}`;
      return null;
    },
  },
  {
    id: "multiembed",
    label: "MultiEmbed",
    url: (t) => {
      const imdb = cleanImdb(t.imdb);
      const tmdb = cleanTmdb(t.tmdb);
      if (t.kind === "movie") {
        if (imdb) return `https://multiembed.mov/?video_id=${imdb}`;
        if (tmdb) return `https://multiembed.mov/?video_id=${tmdb}&tmdb=1`;
        return null;
      }
      const { s, e } = se(t);
      if (imdb) return `https://multiembed.mov/?video_id=${imdb}&s=${s}&e=${e}`;
      if (tmdb) return `https://multiembed.mov/?video_id=${tmdb}&tmdb=1&s=${s}&e=${e}`;
      return null;
    },
  },
  {
    id: "2embed",
    label: "2Embed",
    url: (t) => {
      const imdb = cleanImdb(t.imdb);
      const tmdb = cleanTmdb(t.tmdb);
      if (t.kind === "movie") {
        if (imdb) return `https://www.2embed.cc/embed/${imdb}`;
        if (tmdb) return `https://www.2embed.cc/embed/${tmdb}`;
        return null;
      }
      const { s, e } = se(t);
      if (imdb) return `https://www.2embed.cc/embedtv/${imdb}&s=${s}&e=${e}`;
      if (tmdb) return `https://www.2embed.cc/embedtv/${tmdb}&s=${s}&e=${e}`;
      return null;
    },
  },
  {
    id: "embedsoap",
    label: "EmbedSoap",
    url: (t) => {
      const imdb = cleanImdb(t.imdb);
      const tmdb = cleanTmdb(t.tmdb);
      if (t.kind === "movie") {
        if (imdb) return `https://www.embedsoap.com/embed/movie/?imdb=${imdb}`;
        if (tmdb) return `https://www.embedsoap.com/embed/movie/?id=${tmdb}`;
        return null;
      }
      const { s, e } = se(t);
      if (imdb) return `https://www.embedsoap.com/embed/tv/?imdb=${imdb}&s=${s}&e=${e}`;
      if (tmdb) return `https://www.embedsoap.com/embed/tv/?id=${tmdb}&s=${s}&e=${e}`;
      return null;
    },
  },
];

export function providersFor(target: StreamTarget): { provider: StreamProvider; url: string }[] {
  const out: { provider: StreamProvider; url: string }[] = [];
  for (const p of STREAM_PROVIDERS) {
    const url = p.url(target);
    if (url) out.push({ provider: p, url });
  }
  return out;
}
