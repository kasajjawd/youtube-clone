// Embed resolvers used by the streaming clones. TMDB ids are the primary
// handle; IMDb ids are used where a provider accepts them.

export type StreamKind = "movie" | "tv";

export interface StreamTarget {
  kind: StreamKind;
  imdb?: string | null;
  tmdb?: string | null;
  season?: number | null;
  episode?: number | null;
  title?: string | null;
}

export interface StreamProvider {
  id: string;
  label: string;
  url: (t: StreamTarget) => string | null;
}

const imdbOf = (id?: string | null) => {
  if (!id) return null;
  const m = String(id).trim().match(/^(tt)?(\d{5,10})$/i);
  return m ? `tt${m[2]}` : null;
};

const tmdbOf = (id?: string | null) => {
  const n = String(id ?? "").trim();
  return /^\d{1,10}$/.test(n) ? n : null;
};

const se = (t: StreamTarget) => ({
  s: t.season && t.season > 0 ? t.season : 1,
  e: t.episode && t.episode > 0 ? t.episode : 1,
});

// Ordered by how reliably each one responds for movies and episodes. All are
// public embed players in the same family Flixer/VidSrc-style clones use; the
// UI lets the viewer switch servers when one is slow or region-blocked.
export const STREAM_PROVIDERS: StreamProvider[] = [
  {
    id: "vidfast",
    label: "VidFast",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://vidfast.pro/movie/${id}`;
      const { s, e } = se(t);
      return `https://vidfast.pro/tv/${id}/${s}/${e}`;
    },
  },
  {
    id: "vidsrc.xyz",
    label: "VidSrc",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://vidsrc.xyz/embed/movie?tmdb=${id}`;
      const { s, e } = se(t);
      return `https://vidsrc.xyz/embed/tv?tmdb=${id}&season=${s}&episode=${e}`;
    },
  },
  {
    id: "embed.su",
    label: "Embed.su",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://embed.su/embed/movie/${id}`;
      const { s, e } = se(t);
      return `https://embed.su/embed/tv/${id}/${s}/${e}`;
    },
  },
  {
    id: "vidlink",
    label: "VidLink",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://vidlink.pro/movie/${id}`;
      const { s, e } = se(t);
      return `https://vidlink.pro/tv/${id}/${s}/${e}`;
    },
  },
  {
    id: "videasy",
    label: "Videasy",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://player.videasy.net/movie/${id}`;
      const { s, e } = se(t);
      return `https://player.videasy.net/tv/${id}/${s}/${e}`;
    },
  },
  {
    id: "autoembed",
    label: "AutoEmbed",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://player.autoembed.cc/embed/movie/${id}`;
      const { s, e } = se(t);
      return `https://player.autoembed.cc/embed/tv/${id}/${s}/${e}`;
    },
  },
  {
    id: "vidsrc.to",
    label: "VidSrc.to",
    url: (t) => {
      const id = imdbOf(t.imdb) || tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://vidsrc.to/embed/movie/${id}`;
      const { s, e } = se(t);
      return `https://vidsrc.to/embed/tv/${id}/${s}/${e}`;
    },
  },
  {
    id: "111movies",
    label: "111Movies",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://111movies.com/movie/${id}`;
      const { s, e } = se(t);
      return `https://111movies.com/tv/${id}/${s}/${e}`;
    },
  },
  {
    id: "moviesapi",
    label: "MoviesAPI",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://moviesapi.club/movie/${id}`;
      const { s, e } = se(t);
      return `https://moviesapi.club/tv/${id}-${s}-${e}`;
    },
  },
  {
    id: "vidsrc.su",
    label: "VidSrc.su",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://vidsrc.su/embed/movie/${id}`;
      const { s, e } = se(t);
      return `https://vidsrc.su/embed/tv/${id}/${s}/${e}`;
    },
  },
  {
    id: "2embed",
    label: "2Embed",
    url: (t) => {
      const id = imdbOf(t.imdb) || tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://www.2embed.cc/embed/${id}`;
      const { s, e } = se(t);
      return `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}`;
    },
  },
  {
    id: "vixsrc",
    label: "VixSrc",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://vixsrc.to/movie/${id}`;
      const { s, e } = se(t);
      return `https://vixsrc.to/tv/${id}/${s}/${e}`;
    },
  },
  {
    id: "smashy",
    label: "SmashyStream",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://player.smashy.stream/movie/${id}`;
      const { s, e } = se(t);
      return `https://player.smashy.stream/tv/${id}?s=${s}&e=${e}`;
    },
  },
  {
    id: "multiembed",
    label: "MultiEmbed",
    url: (t) => {
      const imdb = imdbOf(t.imdb);
      const id = imdb || tmdbOf(t.tmdb);
      if (!id) return null;
      const suffix = imdb ? "" : "&tmdb=1";
      if (t.kind === "movie") return `https://multiembed.mov/?video_id=${id}${suffix}`;
      const { s, e } = se(t);
      return `https://multiembed.mov/?video_id=${id}${suffix}&s=${s}&e=${e}`;
    },
  },
  {
    id: "embedsoap",
    label: "EmbedSoap",
    url: (t) => {
      const imdb = imdbOf(t.imdb);
      const id = imdb || tmdbOf(t.tmdb);
      if (!id) return null;
      const q = imdb ? `imdb=${id}` : `id=${id}`;
      if (t.kind === "movie") return `https://www.embedsoap.com/embed/movie/?${q}`;
      const { s, e } = se(t);
      return `https://www.embedsoap.com/embed/tv/?${q}&s=${s}&e=${e}`;
    },
  },
  {
    id: "vidsrc.me",
    label: "VidSrc.me",
    url: (t) => {
      const imdb = imdbOf(t.imdb);
      const id = imdb || tmdbOf(t.tmdb);
      if (!id) return null;
      const q = imdb ? `imdb=${id}` : `tmdb=${id}`;
      if (t.kind === "movie") return `https://vidsrc.me/embed/movie?${q}`;
      const { s, e } = se(t);
      return `https://vidsrc.me/embed/tv?${q}&season=${s}&episode=${e}`;
    },
  },
];

export function providersFor(target: StreamTarget) {
  const out: { provider: StreamProvider; url: string }[] = [];
  for (const provider of STREAM_PROVIDERS) {
    const url = provider.url(target);
    if (url) out.push({ provider, url });
  }
  return out;
}
