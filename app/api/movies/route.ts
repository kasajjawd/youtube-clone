import { NextRequest, NextResponse } from "next/server";
import { httpsify } from "@/lib/media";
import type { MediaItem } from "@/lib/media";
import { MOVIE_GENRES, discoverMovies, img, searchMovies, tmdbConfigured } from "@/lib/tmdb";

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
  const genre = MOVIE_GENRES[sp.get("genre") || ""];

  try {
    const data = q ? await searchMovies(q, page) : await discoverMovies(page, genre);

    const items: MediaItem[] = (data.results || [])
      .filter((m: any) => m.id && (m.title || m.original_title))
      .map((m: any) => ({
        id: String(m.id),
        type: "movie",
        title: m.title || m.original_title,
        year: m.release_date ? String(m.release_date).slice(0, 4) : undefined,
        thumbnail: httpsify(img.poster(m.poster_path)),
        backdrop: httpsify(img.backdrop(m.backdrop_path)),
        overview: m.overview || undefined,
        rating:
          typeof m.vote_average === "number" && m.vote_average > 0 ? m.vote_average : undefined,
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
