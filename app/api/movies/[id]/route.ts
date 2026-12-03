import { NextResponse } from "next/server";
import { movieDetails, img, tmdbConfigured } from "@/lib/tmdb";
import { providersFor } from "@/lib/stream";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = params.id;
  if (!/^\d{1,10}$/.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  if (!tmdbConfigured) return NextResponse.json({ error: "TMDB key missing." }, { status: 503 });

  try {
    const m = await movieDetails(id);
    const imdb = m.external_ids?.imdb_id || null;

    const providers = providersFor({ kind: "movie", imdb, tmdb: id, title: m.title }).map((p) => ({
      id: p.provider.id,
      label: p.provider.label,
      url: p.url,
    }));

    return NextResponse.json({
      id,
      title: m.title,
      tagline: m.tagline || "",
      overview: m.overview || "",
      year: m.release_date ? String(m.release_date).slice(0, 4) : "",
      runtime: m.runtime || null,
      rating: m.vote_average || null,
      genres: (m.genres || []).map((g: any) => g.name),
      poster: img.poster(m.poster_path) || "",
      backdrop: img.backdrop(m.backdrop_path) || "",
      imdb,
      providers,
      cast: (m.credits?.cast || []).slice(0, 12).map((c: any) => ({
        name: c.name,
        character: c.character,
        photo: img.profile(c.profile_path) || "",
      })),
      trailer:
        (m.videos?.results || []).find(
          (v: any) => v.type === "Trailer" && v.site === "YouTube"
        )?.key || null,
    });
  } catch {
    return NextResponse.json({ error: "Could not load this movie." }, { status: 502 });
  }
}
