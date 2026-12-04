import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface LrclibItem {
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
  trackName?: string;
  artistName?: string;
}

function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function getJson(url: string): Promise<any> {
  const res = await fetch(url, {
    headers: { "User-Agent": "JewTube/1.0 (lyrics lookup)" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res?.ok) return null;
  return res.json().catch(() => null);
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const title = (sp.get("title") || "").trim();
  const artist = (sp.get("artist") || "").trim();
  if (!title) return NextResponse.json({ lyrics: null });

  try {
    // 1) Direct lookup (best when title/artist are clean)
    const direct = await getJson(
      `https://lrclib.net/api/get?artist_name=${encodeURIComponent(artist)}&track_name=${encodeURIComponent(title)}`
    );
    const directLyrics = direct?.plainLyrics || direct?.syncedLyrics;
    if (typeof directLyrics === "string" && directLyrics.trim()) {
      return NextResponse.json({ lyrics: cleanLyrics(directLyrics) });
    }

    // 2) Search fallback
    const q = [artist, title].filter(Boolean).join(" ");
    const list = await getJson(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`);
    if (Array.isArray(list) && list.length) {
      const wantTitle = normalize(title);
      const wantArtist = normalize(artist);
      let best: LrclibItem | undefined;
      let bestScore = -1;
      for (const item of list as LrclibItem[]) {
        const t = normalize(item.trackName || "");
        const a = normalize(item.artistName || "");
        let score = 0;
        if (t === wantTitle) score += 5;
        else if (t && wantTitle && (t.includes(wantTitle) || wantTitle.includes(t))) score += 3;
        if (wantArtist && a && (a.includes(wantArtist) || wantArtist.includes(a))) score += 2;
        if ((item.plainLyrics || "").trim()) score += 1;
        if (score > bestScore) {
          bestScore = score;
          best = item;
        }
      }
      const lyrics = best?.plainLyrics || best?.syncedLyrics;
      if (typeof lyrics === "string" && lyrics.trim()) {
        return NextResponse.json({ lyrics: cleanLyrics(lyrics) });
      }
    }
  } catch {
    // fall through
  }

  return NextResponse.json({ lyrics: null });
}

function cleanLyrics(raw: string) {
  // Strip synced timestamp tags like [00:12.34]
  return raw
    .replace(/^\[(\d{2}:\d{2}[.:]\d{2,3})\]\s*/gm, "")
    .replace(/\r\n/g, "\n")
    .trim();
}
