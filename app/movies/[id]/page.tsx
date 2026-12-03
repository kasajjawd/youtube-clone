"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Clock, Star } from "lucide-react";
import EmbedPlayer, { type PlayerSource } from "@/components/EmbedPlayer";
import { providersFor } from "@/lib/stream";

interface Movie {
  id: string;
  title: string;
  tagline: string;
  overview: string;
  year: string;
  runtime: number | null;
  rating: number | null;
  genres: string[];
  poster: string;
  imdb: string | null;
  providers: PlayerSource[];
  cast: { name: string; character: string; photo: string }[];
  trailer: string | null;
}

export default function MoviePage() {
  const { id } = useParams<{ id: string }>();
  const [m, setM] = useState<Movie | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setM(null);
    setError("");
    fetch(`/api/movies/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d) => (d.error ? setError(d.error) : setM(d)))
      .catch(() => setError("Could not load this movie."));
  }, [id]);

  // Build stream sources on the client as well, so movies behave exactly like
  // series episodes even if the details endpoint omits them.
  const sources = useMemo<PlayerSource[]>(() => {
    if (!m) return [];
    const built = providersFor({
      kind: "movie",
      imdb: m.imdb,
      tmdb: m.id,
      title: m.title,
    }).map((p) => ({ id: p.provider.id, label: p.provider.label, url: p.url }));
    return built.length > 0 ? built : m.providers || [];
  }, [m]);

  if (error)
    return (
      <div className="max-w-5xl mx-auto">
        <Link
          href="/movies"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Movies &amp; Series
        </Link>
        <p className="text-sm text-red-400">{error}</p>
      </div>
    );

  if (!m)
    return (
      <div className="max-w-5xl mx-auto animate-pulse">
        <div className="aspect-video bg-zinc-800 rounded-xl" />
        <div className="h-6 bg-zinc-800 rounded mt-4 w-1/2" />
      </div>
    );

  return (
    <div className="max-w-5xl mx-auto">
      <Link
        href="/movies"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Movies &amp; Series
      </Link>

      <EmbedPlayer title={m.title} sources={sources} videoId={m.trailer} />

      <div className="flex gap-5 mt-5">
        {m.poster && (
          <img src={m.poster} alt={m.title} className="w-28 sm:w-36 rounded-xl shrink-0 object-cover" />
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{m.title}</h1>
          {m.tagline && <p className="text-sm italic text-zinc-400 mt-0.5">{m.tagline}</p>}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-400 mt-2">
            {m.year && <span>{m.year}</span>}
            {m.runtime ? (
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {m.runtime} min
              </span>
            ) : null}
            {typeof m.rating === "number" && (
              <span className="flex items-center gap-1 text-white font-semibold">
                <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                {m.rating.toFixed(1)}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {m.genres.map((g) => (
              <span key={g} className="bg-zinc-800 text-xs px-2.5 py-1 rounded-full">
                {g}
              </span>
            ))}
          </div>
          {m.overview && <p className="mt-4 text-sm text-zinc-300 leading-relaxed">{m.overview}</p>}
        </div>
      </div>

      {m.cast.length > 0 && (
        <section className="mt-8">
          <h2 className="font-bold mb-3">Cast</h2>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {m.cast.map((c, i) => (
              <div key={i} className="w-24 shrink-0 text-center">
                <div className="w-20 h-20 mx-auto rounded-full bg-zinc-800 overflow-hidden flex items-center justify-center font-bold">
                  {c.photo ? (
                    <img src={c.photo} alt={c.name} className="w-full h-full object-cover" />
                  ) : (
                    c.name[0]
                  )}
                </div>
                <p className="text-xs font-semibold mt-2 line-clamp-1">{c.name}</p>
                <p className="text-[11px] text-zinc-400 line-clamp-1">{c.character}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
