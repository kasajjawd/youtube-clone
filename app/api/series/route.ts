import { NextRequest, NextResponse } from "next/server";
import { httpsify } from "@/lib/media";
import type { MediaItem } from "@/lib/media";

// Source: TVmaze public API (no API key needed)
const API = "https://api.tvmaze.com";
const PAGE_SIZE = 24;
const TTL = 6 * 60 * 60 * 1000;

const cache: Record<string, { at: number; data: any[] }> = {};

async function tv(path: string) {
  const res = await fetch(`${API}${path}`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Upstream ${res.status}`);
  return res.json();
}

function toItem(show: any): MediaItem {
  return {
    id: String(show.id),
    type: "series",
    title: show.name,
    year: show.premiered ? String(show.premiered).slice(0, 4) : undefined,
    thumbnail: httpsify(show.image?.medium),
    subtitle: (show.genres || []).slice(0, 2).join(" • ") || undefined,
    rating: typeof show.rating?.average === "number" ? show.rating.average : undefined,
  };
}

async function airingNow(): Promise<any[]> {
  const hit = cache.airing;
  if (hit && Date.now() - hit.at < TTL) return hit.data;

  // Try both web schedule and regular schedule for better coverage
  const [web, regular] = await Promise.all([
    tv("/schedule/web").catch(() => []),
    tv("/schedule").catch(() => []),
  ]);

  const seen = new Set<number>();
  const shows: any[] = [];

  for (const ep of [...web, ...regular]) {
    const show = ep?._embedded?.show || ep?.show;
    if (!show || seen.has(show.id) || !show.image) continue;
    // Keep Scripted + Animation (many popular shows)
    if (show.type && !["Scripted", "Animation"].includes(show.type)) continue;
    seen.add(show.id);
    shows.push(show);
  }

  shows.sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0));

  // If airing list is too small, fall back to top shows so the tab never looks empty
  if (shows.length < 8) {
    const top = await topShows();
    cache.airing = { at: Date.now(), data: top };
    return top;
  }

  cache.airing = { at: Date.now(), data: shows };
  return shows;
}

async function topShows(): Promise<any[]> {
  const hit = cache.top;
  if (hit && Date.now() - hit.at < TTL) return hit.data;

  const pages = await Promise.all([0, 1, 2, 3, 4].map((p) => tv(`/shows?page=${p}`).catch(() => [])));
  const shows = (pages.flat() as any[])
    .filter((s) => s.image && typeof s.rating?.average === "number" && s.rating.average >= 7.0)
    .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0))
    .slice(0, 150);

  if (shows.length) cache.top = { at: Date.now(), data: shows };
  return shows;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim().slice(0, 80);
  // Default to "top" – much more reliable than sparse airing schedule
  const sort = sp.get("sort") === "airing" ? "airing" : "top";
  const page = Math.min(Math.max(parseInt(sp.get("page") || "1", 10) || 1, 1), 50);

  try {
    let shows: any[];
    if (q) {
      const results: any[] = await tv(`/search/shows?q=${encodeURIComponent(q)}`);
      shows = results.map((r) => r.show).filter((s) => s && s.image);
    } else {
      shows = sort === "airing" ? await airingNow() : await topShows();
    }

    const slice = shows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    return NextResponse.json({
      items: slice.map(toItem),
      total: shows.length,
      page,
      pageSize: PAGE_SIZE,
      source: "TVmaze",
    });
  } catch {
    return NextResponse.json(
      { items: [], total: 0, page, pageSize: PAGE_SIZE, error: "Could not reach the series source." },
      { status: 502 }
    );
  }
}
