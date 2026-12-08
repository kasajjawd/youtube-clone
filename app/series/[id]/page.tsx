import { notFound } from "next/navigation";
import StreamPlayer, { type Episode } from "@/components/StreamPlayer";

const KEY = process.env.TMDB_API_KEY;

async function getShow(id: string) {
  if (!KEY) return null;
  const res = await fetch(
    `https://api.themoviedb.org/3/tv/${id}?api_key=${KEY}` +
      `&append_to_response=external_ids,credits,videos`,
    { next: { revalidate: 3600 } }
  );
  if (!res.ok) return null;
  return res.json();
}

async function getEpisodes(id: string, seasons: number[]) {
  const out: Record<number, Episode[]> = {};
  await Promise.all(
    seasons.slice(0, 25).map(async (s) => {
      const res = await fetch(
        `https://api.themoviedb.org/3/tv/${id}/season/${s}?api_key=${KEY}`,
        { next: { revalidate: 3600 } }
      );
      if (!res.ok) return;
      const data = await res.json();
      out[s] = (data.episodes ?? []).map((e: any) => ({
        n: e.episode_number,
        name: e.name || `Episode ${e.episode_number}`,
        overview: e.overview || "",
        still: e.still_path ?? null,
        air: e.air_date ?? null,
        runtime: e.runtime ?? null,
      }));
    })
  );
  return out;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const show = await getShow(id);
  return { title: show ? `${show.name} — JewTube` : "Not found — JewTube" };
}

export default async function SeriesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const show = await getShow(id);
  if (!show) notFound();

  const imdb: string | null =
    show.external_ids?.imdb_id ?? show.imdb_id ?? null;

  const regularSeasons: number[] = (show.seasons ?? [])
    .filter((s: any) => s.season_number > 0 && s.episode_count > 0)
    .map((s: any) => s.season_number);

  const episodesBySeason = regularSeasons.length
    ? await getEpisodes(String(show.id), regularSeasons)
    : {};

  const firstSeason = regularSeasons[0] ?? 1;
  const year = (show.first_air_date || "").slice(0, 4);
  const cast = (show.credits?.cast ?? []).slice(0, 12);

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 text-neutral-100">
      {show.backdrop_path && (
        <div className="relative -mx-4 mb-6 h-56 w-[calc(100%+2rem)] overflow-hidden md:h-72">
          <img
            src={`https://image.tmdb.org/t/p/w1280${show.backdrop_path}`}
            alt=""
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f0f0f] to-transparent" />
        </div>
      )}

      <div className="mb-6 flex gap-5">
        <div className="hidden h-[210px] w-[140px] shrink-0 overflow-hidden rounded-lg bg-neutral-800 ring-1 ring-white/10 sm:block">
          {show.poster_path && (
            <img
              src={`https://image.tmdb.org/t/p/w342${show.poster_path}`}
              alt={show.name}
              className="h-full w-full object-cover"
            />
          )}
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold md:text-3xl">{show.name}</h1>
          <p className="mt-1 text-sm text-neutral-400">
            {[year, show.number_of_seasons ? `${show.number_of_seasons} seasons` : null,
              show.vote_average ? `★ ${show.vote_average.toFixed(1)}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-300">
            {show.overview}
          </p>
        </div>
      </div>

      <StreamPlayer
        kind="tv"
        tmdb={String(show.id)}
        imdb={imdb}
        title={show.name}
        seasons={regularSeasons}
        episodesBySeason={episodesBySeason}
        initialSeason={firstSeason}
        initialEpisode={1}
      />

      {cast.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-400">
            Cast
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {cast.map((c: any) => (
              <div key={c.id} className="w-24 shrink-0">
                <div className="h-32 w-24 overflow-hidden rounded-lg bg-neutral-800">
                  {c.profile_path && (
                    <img
                      src={`https://image.tmdb.org/t/p/w185${c.profile_path}`}
                      alt={c.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  )}
                </div>
                <p className="mt-1 truncate text-xs text-neutral-300">{c.name}</p>
                <p className="truncate text-[11px] text-neutral-500">{c.character}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
