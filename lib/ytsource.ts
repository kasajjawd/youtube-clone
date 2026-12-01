// Server-side helper: finds full-length, embeddable videos via YouTube's search
// (same InnerTube endpoint the rest of the app already uses). Playback itself
// always happens in YouTube's own embedded player.

const HEADERS = {
  "Content-Type": "application/json",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
  Origin: "https://www.youtube.com",
  Referer: "https://www.youtube.com/",
};

const CONTEXT = {
  client: { clientName: "WEB", clientVersion: "2.20261101.01.00", hl: "en", gl: "US" },
};

// Search "params" filters (video only / video + longer than 20 minutes)
export const FILTER_VIDEO = "EgIQAQ==";
export const FILTER_VIDEO_OVER_20 = "EgQQARgC";

// Channels that officially publish free, ad-supported full movies/episodes.
// Results from these are ranked first. Edit freely.
export const PREFERRED_CHANNELS = [
  "popcornflix",
  "filmrise",
  "timeless media",
  "cinedigm",
  "movie central",
  "full movies",
];

export interface YtVideo {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  minutes: number;
  durationText: string;
  views: string;
}

export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function isPreferred(channel: string): boolean {
  const c = norm(channel);
  return PREFERRED_CHANNELS.some((p) => c.includes(p));
}

function parseDuration(text?: string): number {
  if (!text) return 0;
  const parts = text.split(":").map((n) => parseInt(n, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0) / 60;
}

function collect(root: any): { videos: YtVideo[]; token?: string } {
  const videos: YtVideo[] = [];
  const seen = new Set<string>();
  let token: string | undefined;
  const stack = [root];

  while (stack.length) {
    const node = stack.pop();
    if (!node || typeof node !== "object") continue;

    const t = node.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
    if (t && !token) token = t;

    const v = node.videoRenderer;
    if (v?.videoId && !seen.has(v.videoId)) {
      seen.add(v.videoId);
      const durationText = v.lengthText?.simpleText || "";
      videos.push({
        id: v.videoId,
        title: v.title?.runs?.map((r: any) => r.text).join("") || v.title?.simpleText || "",
        channelTitle:
          v.ownerText?.runs?.[0]?.text || v.longBylineText?.runs?.[0]?.text || "",
        thumbnail: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
        minutes: parseDuration(durationText),
        durationText,
        views: v.shortViewCountText?.simpleText || v.viewCountText?.simpleText || "",
      });
    }

    for (const k in node) {
      const child = node[k];
      if (child && typeof child === "object") stack.push(child);
    }
  }
  return { videos, token };
}

const TTL = 60 * 60 * 1000;
const cache = new Map<string, { at: number; data: YtVideo[] }>();

export async function searchVideos(
  query: string,
  opts: { pages?: number; filter?: string } = {}
): Promise<YtVideo[]> {
  const pages = opts.pages ?? 2;
  const key = `${opts.filter || ""}|${pages}|${query}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;

  const out: YtVideo[] = [];
  const seen = new Set<string>();
  let continuation: string | undefined;

  for (let p = 0; p < pages; p++) {
    const body: any = continuation
      ? { context: CONTEXT, continuation }
      : { context: CONTEXT, query, ...(opts.filter ? { params: opts.filter } : {}) };

    const res = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
      method: "POST",
      headers: HEADERS,
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      if (p === 0) throw new Error(`Upstream ${res.status}`);
      break;
    }
    const { videos, token } = collect(await res.json());
    for (const v of videos) {
      if (!seen.has(v.id)) {
        seen.add(v.id);
        out.push(v);
      }
    }
    continuation = token;
    if (!continuation) break;
  }

  if (cache.size > 200) cache.clear();
  cache.set(key, { at: Date.now(), data: out });
  return out;
}

export const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export function cleanTitle(t: string): string {
  return t
    .replace(/[\[(]?\s*(full|free|complete)\s+(hd\s+)?(movie|film)s?\s*[\])]?/gi, "")
    .replace(/\s*[|•]\s*(official|free|hd|english|subtitles?).*$/i, "")
    .replace(/\s{2,}/g, " ")
    .replace(/[\s|\-–:•]+$/g, "")
    .trim();
}
