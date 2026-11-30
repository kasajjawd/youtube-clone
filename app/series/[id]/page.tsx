"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronDown, ExternalLink, Search, Star, Tv } from "lucide-react";

interface Episode {
  id: number;
  season: number;
  number: number | null;
  name: string;
  airdate?: string;
  runtime?: number;
  summary?: string;
  image?: string;
}

interface Series {
  id: string;
  name: string;
  summary: string;
  genres: string[];
  status?: string;
  premiered?: string;
  ended?: string;
  rating: number | null;
  runtime: number | null;
  language?: string;
  network?: string;
  officialSite?: string;
  pageUrl?: string;
  image?: string;
  episodes: Episode[];
  cast: { person: string; character: string; image?: string }[];
}

const pad = (n: number | null) => String(n ?? 0).padStart(2, "0");
const searchHref = (q: string) => `/results?search_query=${encodeURIComponent(q)}`;

export default function SeriesDetailPage() {
  const params = useParams<{ id: string }>();
  const id = String(params.id);
  const [show, setShow] = useState<Series | null>(null);
  const [error, setError] = useState("");
  const [season, setSeason] = useState<number | null>(null);
  const [openEp, setOpenEp] = useState<number | null>(null);

  useEffect(() => {
    setShow(null);
    setError("");
    setOpenEp(null);
    fetch(`/api/series/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) return setError(d.error);
        setShow(d);
        const seasons = Array.from(new Set<number>(d.episodes.map((e: Episode) => e.season))).sort(
          (a, b) => a - b
        );
        setSeason(seasons[0] ?? null);
      })
      .catch(() => setError("Could not load this series."));
  }, [id]);

  const seasons = useMemo(
    () => Array.from(new Set((show?.episodes ?? []).map((e) => e.season))).sort((a, b) => a - b),
    [show]
  );
  const episodes = (show?.episodes ?? []).filter((e) => e.season === season);

  return (
    <div className="max-w-5xl mx-auto">
      <Link
        href="/movies?tab=series"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Movies &amp; Series
      </Link>

      {error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : !show ? (
        <div className="animate-pulse flex gap-6">
          <div className="w-48 aspect-[2/3] bg-zinc-800 rounded-xl shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="h-7 bg-zinc-800 rounded w-1/2" />
            <div className="h-4 bg-zinc-800 rounded w-3/4" />
            <div className="h-4 bg-zinc-800 rounded w-2/3" />
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="w-40 sm:w-52 aspect-[2/3] bg-zinc-800 rounded-xl overflow-hidden shrink-0 flex items-center justify-center">
              {show.image ? (
                <img src={show.image} alt={show.name} className="w-full h-full object-cover" />
              ) : (
                <Tv className="w-10 h-10 text-zinc-600" />
              )}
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
                {show.premiered && (
                  <span>
                    {show.premiered.slice(0, 4)}
                    {show.ended ? `–${show.ended.slice(0, 4)}` : show.status === "Running" ? "–present" : ""}
                  </span>
                )}
                {show.status && <span>{show.status}</span>}
                {show.network && <span>{show.network}</span>}
                {show.runtime && <span>{show.runtime} min</span>}
                {show.language && <span>{show.language}</span>}
              </div>

              {show.genres.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {show.genres.map((g) => (
                    <span key={g} className="bg-zinc-800 text-xs px-2.5 py-1 rounded-full">
                      {g}
                    </span>
                  ))}
                </div>
              )}

              {show.summary && (
                <p className="mt-4 text-sm text-zinc-300 whitespace-pre-line">{show.summary}</p>
              )}

              <div className="flex flex-wrap items-center gap-3 mt-4 text-sm">
                <Link
                  href={searchHref(`${show.name} official trailer`)}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2 rounded-full transition"
                >
                  <Search className="w-4 h-4" /> Search trailer
                </Link>
                {show.officialSite && (
                  <a
                    href={show.officialSite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-emerald-400 hover:underline"
                  >
                    Official site <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {show.pageUrl && (
                  <a
                    href={show.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-white"
                  >
                    TVmaze <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {show.cast.length > 0 && (
            <section className="mt-8">
              <h2 className="font-bold mb-3">Cast</h2>
              <div className="flex gap-4 overflow-x-auto pb-2">
                {show.cast.map((c, i) => (
                  <div key={i} className="w-24 shrink-0 text-center">
                    <div className="w-20 h-20 mx-auto rounded-full bg-zinc-800 overflow-hidden flex items-center justify-center font-bold">
                      {c.image ? (
                        <img src={c.image} alt={c.person} className="w-full h-full object-cover" />
                      ) : (
                        c.person?.[0]
                      )}
                    </div>
                    <p className="text-xs font-semibold mt-2 line-clamp-1">{c.person}</p>
                    <p className="text-[11px] text-zinc-400 line-clamp-1">{c.character}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="mt-8">
            <h2 className="font-bold mb-1">Episodes</h2>
            <p className="text-xs text-zinc-500 mb-3">
              Click an episode for details and to search for it on YewTube.
            </p>
            {seasons.length === 0 ? (
              <p className="text-sm text-zinc-400">No episode data available.</p>
            ) : (
              <>
                <div className="flex gap-2 overflow-x-auto pb-3">
                  {seasons.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setSeason(s);
                        setOpenEp(null);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                        season === s ? "bg-white text-black" : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                      }`}
                    >
                      Season {s}
                    </button>
                  ))}
                </div>

                <ul className="space-y-3">
                  {episodes.map((e) => {
                    const open = openEp === e.id;
                    const code = `S${pad(e.season)}E${pad(e.number)}`;
                    return (
                      <li
                        key={e.id}
                        className={`bg-zinc-900/80 border rounded-xl transition ${
                          open ? "border-emerald-600/60" : "border-zinc-800 hover:border-zinc-700"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setOpenEp(open ? null : e.id)}
                          className="w-full flex gap-4 p-3 text-left"
                          aria-expanded={open}
                        >
                          <div className="w-28 sm:w-36 aspect-video bg-zinc-800 rounded-lg overflow-hidden shrink-0">
                            {e.image && (
                              <img src={e.image} alt={e.name} className="w-full h-full object-cover" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold">
                              {e.number != null ? `${e.number}. ` : ""}
                              {e.name}
                            </p>
                            <p className="text-xs text-zinc-400 mt-0.5">
                              {[e.airdate, e.runtime ? `${e.runtime} min` : ""].filter(Boolean).join(" • ")}
                            </p>
                            {!open && e.summary && (
                              <p className="text-xs text-zinc-300 mt-1.5 line-clamp-2">{e.summary}</p>
                            )}
                          </div>
                          <ChevronDown
                            className={`w-5 h-5 text-zinc-400 shrink-0 transition ${open ? "rotate-180" : ""}`}
                          />
                        </button>

                        {open && (
                          <div className="px-3 pb-4 pt-1">
                            <p className="text-sm text-zinc-300 whitespace-pre-line">
                              {e.summary || "No summary available for this episode."}
                            </p>
                            <div className="flex flex-wrap gap-3 mt-4">
                              <Link
                                href={searchHref(`${show.name} ${code}`)}
                                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-4 py-2 rounded-full transition"
                              >
                                <Search className="w-4 h-4" /> Search on YewTube
                              </Link>
                              <Link
                                href={searchHref(`${show.name} ${e.name}`)}
                                className="inline-flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-sm font-medium px-4 py-2 rounded-full transition"
                              >
                                Search by title
                              </Link>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
