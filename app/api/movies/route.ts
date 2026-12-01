import { NextRequest, NextResponse } from "next/server";
import type { MediaItem } from "@/lib/media";
import { FILTER_VIDEO_OVER_20, cleanTitle, isPreferred, norm, searchVideos } from "@/lib/ytsource";

// Source: full-length movies on YouTube (free, ad-supported uploads), played in
// YouTube's own embedded player. Replaces the old Internet Archive source.
export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;
const MIN_MINUTES = 60;

const GENRES: Record<string, string> = {
  popular: "full movie",
  action: "action full movie",
  comedy: "comedy full movie",
  drama: "drama full movie",
  horror: "horror full movie",
  scifi: "sci-fi full movie",
  family: "family full movie",
};

const JUNK = /\b(trailer|review|reaction|explained|recap|ending|teaser|clip|scene|soundtrack|audiobook|podcast)\b/i;

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim().slice(0, 80);
  const page = Math.min(Math.max(parseInt(sp.get("page") || "1", 10) || 1, 1), 20);
  const genre = GENRES[sp.get("sort") || ""] || GENRES.popular;

  const query = q ? `${q} full movie` : genre;

  try {
    const found = await searchVideos(query, { pages: 5, filter: FILTER_VIDEO_OVER_20 });
    const wanted = q ? norm(q).split(" ").filter(Boolean) : [];

    const kept = found
      .filter((v) => v.minutes >= MIN_MINUTES && v.minutes <= 240 && !JUNK.test(v.title))
      .filter((v) => {
        const t = norm(v.title);
        return wanted.every((w) => t.includes(w));
      })
      .map((v, i) => ({ v, i }))
      .sort((a, b) => Number(isPreferred(b.v.channelTitle)) - Number(isPreferred(a.v.channelTitle)) || a.i - b.i)
      .map(({ v }) => v);

    const slice = kept.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const items: MediaItem[] = slice.map((v) => ({
      id: v.id,
      type: "movie",
      title: cleanTitle(v.title) || v.title,
      year: v.title.match(/\b(19|20)\d{2}\b/)?.[0],
      thumbnail: v.thumbnail,
      subtitle: [v.channelTitle, v.durationText].filter(Boolean).join(" • "),
    }));

    return NextResponse.json({
      items,
      total: kept.length,
      page,
      pageSize: PAGE_SIZE,
      source: "YouTube",
    });
  } catch {
    return NextResponse.json(
      { items: [], total: 0, page, pageSize: PAGE_SIZE, error: "Could not reach the movie source." },
      { status: 502 }
    );
  }
}
