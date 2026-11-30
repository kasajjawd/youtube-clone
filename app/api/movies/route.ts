import { NextRequest, NextResponse } from "next/server";
import { firstOf } from "@/lib/media";
import type { MediaItem } from "@/lib/media";

// Source: Internet Archive – public-domain "feature_films" collection (no API key needed)
// These are mostly older films (pre-1970s). Modern commercial movies are copyrighted
// and cannot be freely streamed.
const PAGE_SIZE = 24;
const NON_WORD = new RegExp("[^\\p{L}\\p{N}\\s]", "gu");
const SORTS: Record<string, string> = {
  popular: "downloads desc",
  recent: "addeddate desc",
  title: "titleSorter asc",
};

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;

  const words = (sp.get("q") || "")
    .replace(NON_WORD, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
  const page = Math.min(Math.max(parseInt(sp.get("page") || "1", 10) || 1, 1), 200);
  const sort = SORTS[sp.get("sort") || ""] || SORTS.popular;

  // Prefer English-language titles when no search is active (cleaner results)
  let query = "collection:feature_films AND mediatype:movies";
  if (words.length) {
    // More flexible search: require all words somewhere in the title
    query += " AND " + words.map((w) => `title:(${w})`).join(" AND ");
  } else {
    // When browsing (no search), bias toward English to avoid non-English religious films etc.
    query += " AND language:English";
  }

  const params = new URLSearchParams();
  params.set("q", query);
  ["identifier", "title", "year", "creator", "downloads"].forEach((f) => params.append("fl[]", f));
  params.append("sort[]", sort);
  params.set("rows", String(PAGE_SIZE));
  params.set("page", String(page));
  params.set("output", "json");

  try {
    const res = await fetch(`https://archive.org/advancedsearch.php?${params}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Upstream ${res.status}`);
    const json = await res.json();
    const docs: any[] = json?.response?.docs ?? [];

    const items: MediaItem[] = docs.map((d) => ({
      id: d.identifier,
      type: "movie",
      title: firstOf(d.title) || d.identifier,
      year: d.year ? String(d.year) : undefined,
      thumbnail: `https://archive.org/services/img/${encodeURIComponent(d.identifier)}`,
      subtitle: firstOf(d.creator) || undefined,
    }));

    return NextResponse.json({
      items,
      total: json?.response?.numFound ?? items.length,
      page,
      pageSize: PAGE_SIZE,
      source: "Internet Archive",
    });
  } catch {
    return NextResponse.json(
      { items: [], total: 0, page, pageSize: PAGE_SIZE, error: "Could not reach the movie source." },
      { status: 502 }
    );
  }
}
