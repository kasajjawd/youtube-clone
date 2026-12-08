import Link from "next/link";
import { notFound } from "next/navigation";
import StreamPlayer from "@/components/StreamPlayer";

const KEY = process.env.TMDB_API_KEY;

async function getMovie(id: string) {
  if (!KEY) return null;
  const res = await fetch(
    `https://api.themoviedb.org/3/movie/${id}?api_key=${KEY}` +
      `&append_to_response=external_ids,credits,videos`,
    { next: { revalidate: 3600 } }
  );
  if (!res.ok) return null;
  return res.json();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const movie = await getMovie(id);
  return { title: movie ? `${movie.title} — JewTube` : "Not found — JewTube" };
}

export default async function MoviePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const movie = await getMovie(id);
  if (!movie) notFound();

  const imdb: string | null =
    movie.external_ids?.imdb_id ?? movie.imdb_id ?? null;
  const year = (movie.release_date || "").slice(0, 4);
  const runtime = movie.runtime
    ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m`
    : null;
  const cast = (movie.credits?.cast ?? []).slice(0, 12);
  const trailer = (movie.videos?.results ?? []).find(
    (v: any) => v.type === "Trailer" && v.site === "YouTube"
  );

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 text-neutral-100">
      {movie.backdrop_path && (
        <div className="relative -mx-4 mb-6 h-56 w-[calc(100%+2rem)] overflow-hidden md:h-72">
          <img
            src={`https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`}
            alt=""
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f0f0f] to-transparent" />
        </div>
      )}

      <div className="mb-6 flex gap-5">
        <div className="hidden h-[210px] w-[140px] shrink-0 overflow-hidden rounded-lg bg-neutral-800 ring-1 ring-white/10 sm:block">
          {movie.poster_path && (
            <img
              src={`https://image.tmdb.org/t/p/w342${movie.poster_path}`}
              alt={movie.title}
              className="h-full w-full object-cover"
            />
          )}
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold md:text-3xl">{movie.title}</h1>
          <p className="mt-1 text-sm text-neutral-400">
            {[year, runtime, movie.vote_average ? `★ ${movie.vote_average.toFixed(1)}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {movie.genres?.length > 0 && (
            <p className="mt-1 text-xs text-neutral-500">
              {movie.genres.map((g: any) => g.name).join(", ")}
            </p>
          )}
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-300">
            {movie.overview}
          </p>
        </div>
      </div>

      <StreamPlayer
        kind="movie"
        tmdb={String(movie.id)}
        imdb={imdb}
        title={movie.title}
      />

      {trailer && (
        <Link
          href={`https://www.youtube.com/watch?v=${trailer.key}`}
          target="_blank"
          className="mt-4 inline-block text-sm text-neutral-400 underline hover:text-neutral-200"
        >
          Watch trailer
        </Link>
      )}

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
