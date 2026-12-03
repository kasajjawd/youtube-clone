import { NextRequest, NextResponse } from "next/server";
import { httpsify } from "@/lib/media";
import type { MediaItem } from "@/lib/media";
import { TV_GENRES, discoverTv, img, searchTv, tmdbConfigured } from "@/lib/tmdb";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 20;

export async function GET(req: NextRequest) {
  if (!tmdbConfigured) {
    return NextResponse.json(
      { items: [], total: 0, error: "TMDB key missing.", code: "NO_TMDB" },
      { status: 503 }
    );
  }

  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim().slice(0, 80);
  const page = Math.min(Math.max(parseInt(sp.get("page") || "1", 10) || 1, 1), 500);
  const genre = TV_GENRES[sp.get("genre") || ""];

  try {
    const data = q ? await searchTv(q, page) : await discoverTv(page, genre);

    const items: MediaItem[] = (data.results || [])
      .filter((s: any) => s.id && (s.name || s.original_name))
      .map((s: any) => ({
        id: String(s.id),
        type: "series",
        title: s.name || s.original_name,
        year: s.first_air_date ? String(s.first_air_date).slice(0, 4) : undefined,
        thumbnail: httpsify(img.poster(s.poster_path)),
        backdrop: httpsify(img.backdrop(s.backdrop_path)),
        overview: s.overview || undefined,
        rating:
          typeof s.vote_average === "number" && s.vote_average > 0 ? s.vote_average : undefined,
        subtitle: (s.origin_country || []).join(", ") || undefined,
        source: "tmdb",
      }));

    return NextResponse.json({
      items,
      total: Math.min(data.total_results || 0, (data.total_pages || 0) * PAGE_SIZE),
      page,
      pageSize: PAGE_SIZE,
      source: "TMDB",
    });
  } catch {
    return NextResponse.json(
      { items: [], total: 0, error: "Catalog unreachable." },
      { status: 502 }
    );
  }
}
