"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ChevronDown, Play, Star } from "lucide-react";
import EmbedPlayer, { type PlayerSource } from "@/components/EmbedPlayer";
import { providersFor } from "@/lib/stream";

interface Episode {
  id: string;
  number: number;
  name: string;
  overview: string;
  airDate: string;
  runtime: number | null;
  still: string;
}
interface Season {
  number: number;
  episodes: number;
  year: string;
}
interface Show {
  id: string;
  name: string;
  overview: string;
  status: string;
  firstAir: string;
  rating: number | null;
  genres: string[];
  poster: string;
  imdb: string | null;
  seasons: Season[];
  cast: { name: string; character: string; photo: string }[];
}

export default function SeriesPage() {
  const { id } = useParams<{ id: string }>();
  const [show, setShow] = useState<Show | null>(null);
  const [error, setError] = useState("");
  const [season, setSeason] = useState<number | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [playing, setPlaying] = useState<Episode | null>(null);
  const [sources, setSources] = useState<PlayerSource[]>([]);

  useEffect(() => {
    setShow(null);
    setError("");
    fetch(`/api/series/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) return setError(d.error);
        setShow(d);
        setSeason(d.seasons?.[0]?.number ?? null);
      })
      .catch(() => setError("Could not load this show."));
  }, [id]);

  useEffect(() => {
    if (season == null) return;
    setEpisodes([]);
    fetch(`/api/series/${encodeURIComponent(id)}?season=${season}`)
      .then((r) => r.json())
      .then((d) => setEpisodes(d.episodes || []))
      .catch(() => {});
  }, [id, season]);

  const play = useCallback(
    (ep: Episode) => {
      if (!show) return;
      setPlaying(ep);
      setSources(
        providersFor({
          kind: "tv",
          imdb: show.imdb,
          tmdb: show.id,
          season,
          episode: ep.number,
          title: `${show.name} S${season}E${ep.number}`,
        }).map((p) => ({ id: p.provider.id, label: p.provider.label, url: p.url }))
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [show, season]
  );

  if (error)
    return (
      <div className="max-w-5xl mx-auto">
        <Link
          href="/movies?tab=series"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Movies &amp; Series
        </Link>
        <p className="text-sm text-red-400">{error}</p>
      </div>
    );

  if (!show)
    return (
      <div className="max-w-5xl mx-auto animate-pulse flex gap-6">
        <div className="w-48 aspect-[2/3] bg-zinc-800 rounded-xl shrink-0" />
        <div className="flex-1 space-y-3">
          <div className="h-7 bg-zinc-800 rounded w-1/2" />
          <div className="h-4 bg-zinc-800 rounded w-3/4" />
        </div>
      </div>
    );

  return (
    <div className="max-w-5xl mx-auto">
      <Link
        href="/movies?tab=series"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Movies &amp; Series
      </Link>

      {playing && (
        <div className="mb-6">
          <p className="text-sm text-zinc-400 mb-2">
            Now playing · S{season}E{playing.number} · {playing.name}
          </p>
          <EmbedPlayer title={`${show.name} S${season}E${playing.number}`} sources={sources} />
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-6">
        <div className="w-40 sm:w-52 aspect-[2/3] bg-zinc-800 rounded-xl overflow-hidden shrink-0">
          {show.poster && <img src={show.poster} alt={show.name} className="w-full h-full object-cover" />}
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{show.name}</h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-400 mt-1">
            {typeof show.rating === "number" && (
              <span className="flex items-center gap-1 text-white font-semibold">
                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                {show.rating.toFixed(1)}
              </span>
            )}
            {show.firstAir && <span>{show.firstAir.slice(0, 4)}</span>}
            {show.status && <span>{show.status}</span>}
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {show.genres.map((g) => (
              <span key={g} className="bg-zinc-800 text-xs px-2.5 py-1 rounded-full">
                {g}
              </span>
            ))}
          </div>
          {show.overview && <p className="mt-4 text-sm text-zinc-300 leading-relaxed">{show.overview}</p>}
        </div>
      </div>

      {show.cast.length > 0 && (
        <section className="mt-8">
          <h2 className="font-bold mb-3">Cast</h2>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {show.cast.map((c, i) => (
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

      <section className="mt-8">
        <h2 className="font-bold mb-3">Episodes</h2>
        <div className="flex gap-2 overflow-x-auto pb-3">
          {show.seasons.map((s) => (
            <button
              key={s.number}
              onClick={() => {
                setSeason(s.number);
                setOpen(null);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                season === s.number ? "bg-white text-black" : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
              }`}
            >
              Season {s.number}
            </button>
          ))}
        </div>

        <ul className="space-y-3">
          {episodes.map((e) => {
            const isOpen = open === e.id;
            return (
              <li
                key={e.id}
                className={`bg-zinc-900/80 border rounded-xl ${
                  isOpen ? "border-emerald-600/60" : "border-zinc-800"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : e.id)}
                  className="w-full flex gap-4 p-3 text-left"
                >
                  <div className="w-28 sm:w-36 aspect-video bg-zinc-800 rounded-lg overflow-hidden shrink-0">
                    {e.still && <img src={e.still} alt={e.name} className="w-full h-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      {e.number}. {e.name}
                    </p>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {[e.airDate, e.runtime ? `${e.runtime} min` : ""].filter(Boolean).join(" • ")}
                    </p>
                    {!isOpen && e.overview && (
                      <p className="text-xs text-zinc-300 mt-1.5 line-clamp-2">{e.overview}</p>
                    )}
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-zinc-400 shrink-0 transition ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-3 pb-4">
                    <p className="text-sm text-zinc-300">{e.overview || "No summary for this episode."}</p>
                    <button
                      onClick={() => play(e)}
                      className="mt-4 inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-4 py-2 rounded-full"
                    >
                      <Play className="w-4 h-4" /> Play S{season}E{e.number}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
