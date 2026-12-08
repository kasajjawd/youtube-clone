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

// Ordered by response quality. Dead providers (vidsrc.xyz, embed.su, videasy,
// autoembed, 111movies, moviesapi, smashy, 2embed, embedsoap) are dropped.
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
    id: "vidnest",
    label: "VidNest",
    url: (t) => {
      const id = tmdbOf(t.tmdb);
      if (!id) return null;
      if (t.kind === "movie") return `https://vidnest.fun/movie/${id}`;
      const { s, e } = se(t);
      return `https://vidnest.fun/tv/${id}/${s}/${e}`;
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
  {
    id: "superembed",
    label: "SuperEmbed",
    url: (t) => {
      const imdb = imdbOf(t.imdb);
      const id = imdb || tmdbOf(t.tmdb);
      if (!id) return null;
      const suffix = imdb ? "" : "&tmdb=1";
      if (t.kind === "movie") return `https://www.superembed.stream/?video_id=${id}${suffix}`;
      const { s, e } = se(t);
      return `https://www.superembed.stream/?video_id=${id}${suffix}&s=${s}&e=${e}`;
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
