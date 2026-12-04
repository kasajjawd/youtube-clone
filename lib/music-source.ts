// Server-only: resolves YouTube search results into playable tracks.
import type { MusicTrack } from "./music";
import { parseDuration, splitTitle } from "./music";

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

const MUSIC_FILTER = "EgWKAQIIAWoKEAkQBRAKEAMQBA%3D%3D";
const VIDEO_FILTER = "EgIQAQ==";

function collect(root: any): MusicTrack[] {
  const out: MusicTrack[] = [];
  const seen = new Set<string>();
  const stack = [root];

  while (stack.length) {
    const node = stack.pop();
    if (!node || typeof node !== "object") continue;

    const v = node.videoRenderer;
    if (v?.videoId && !seen.has(v.videoId)) {
      seen.add(v.videoId);
      const raw =
        v.title?.runs?.map((r: any) => r.text).join("") || v.title?.simpleText || "";
      const channel =
        v.ownerText?.runs?.[0]?.text || v.longBylineText?.runs?.[0]?.text || "";
      const { title, artist } = splitTitle(raw, channel);
      const durationText = v.lengthText?.simpleText || "";
      out.push({
        id: v.videoId,
        title,
        artist,
        thumbnail: `https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`,
        duration: parseDuration(durationText),
        durationText,
        views: v.shortViewCountText?.simpleText || v.viewCountText?.simpleText || "",
      });
    }

    for (const k in node) {
      const child = node[k];
      if (child && typeof child === "object") stack.push(child);
    }
  }
  return out;
}

async function run(query: string, pages: number, filter: string) {
  const out: MusicTrack[] = [];
  const seen = new Set<string>();
  let continuation: string | undefined;

  for (let p = 0; p < pages; p++) {
    const body: any = continuation
      ? { context: CONTEXT, continuation }
      : { context: CONTEXT, query, params: filter };

    const res = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
      method: "POST",
      headers: HEADERS,
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    }).catch(() => null);

    if (!res?.ok) break;
    const json = await res.json().catch(() => null);
    if (!json) break;

    for (const t of collect(json)) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        out.push(t);
      }
    }
    continuation = undefined;
    break;
  }
  return out;
}

const TTL = 30 * 60 * 1000;
const cache = new Map<string, { at: number; data: MusicTrack[] }>();

export async function searchTracks(query: string, pages = 1): Promise<MusicTrack[]> {
  const key = `${pages}|${query}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;

  let tracks = await run(query, pages, MUSIC_FILTER);
  if (tracks.length < 4) {
    const fallback = await run(query, pages, VIDEO_FILTER);
    const seen = new Set(tracks.map((t) => t.id));
    tracks = [...tracks, ...fallback.filter((t) => !seen.has(t.id))];
  }
  // Drop jingles / mixes that aren't songs.
  tracks = tracks.filter((t) => t.duration === 0 || t.duration > 45);

  if (cache.size > 250) cache.clear();
  cache.set(key, { at: Date.now(), data: tracks });
  return tracks;
}
