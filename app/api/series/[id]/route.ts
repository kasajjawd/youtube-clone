import { NextRequest, NextResponse } from "next/server";
import { img, seasonDetails, tmdbConfigured, tvDetails } from "@/lib/tmdb";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const id = params.id;
  if (!/^\d{1,10}$/.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  if (!tmdbConfigured) return NextResponse.json({ error: "TMDB key missing." }, { status: 503 });

  const seasonParam = req.nextUrl.searchParams.get("season");

  try {
    if (seasonParam !== null) {
      const n = parseInt(seasonParam, 10);
      if (!Number.isFinite(n) || n < 0)
        return NextResponse.json({ error: "Bad season" }, { status: 400 });

      const s = await seasonDetails(id, n);
      return NextResponse.json({
        season: n,
        episodes: (s.episodes || []).map((e: any) => ({
          id: `${id}-${n}-${e.episode_number}`,
          number: e.episode_number,
          name: e.name || `Episode ${e.episode_number}`,
          overview: e.overview || "",
          airDate: e.air_date || "",
          runtime: e.runtime || null,
          still: img.backdrop(e.still_path) || "",
          rating: e.vote_average || null,
        })),
      });
    }

    const s = await tvDetails(id);

    return NextResponse.json({
      id,
      name: s.name,
      overview: s.overview || "",
      status: s.status || "",
      firstAir: s.first_air_date || "",
      rating: s.vote_average || null,
      genres: (s.genres || []).map((g: any) => g.name),
      poster: img.poster(s.poster_path) || "",
      backdrop: img.backdrop(s.backdrop_path) || "",
      imdb: s.external_ids?.imdb_id || null,
      seasons: (s.seasons || [])
        .filter((x: any) => x.season_number > 0 && x.episode_count > 0)
        .map((x: any) => ({
          number: x.season_number,
          episodes: x.episode_count,
          year: x.air_date ? String(x.air_date).slice(0, 4) : "",
        })),
      cast: (s.aggregate_credits?.cast || []).slice(0, 12).map((c: any) => ({
        name: c.name,
        character: c.roles?.[0]?.character || "",
        photo: img.profile(c.profile_path) || "",
      })),
      trailer:
        (s.videos?.results || []).find(
          (v: any) => v.type === "Trailer" && v.site === "YouTube"
        )?.key || null,
    });
  } catch {
    return NextResponse.json({ error: "Could not load this show." }, { status: 502 });
  }
}
