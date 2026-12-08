"use client";

import { useMemo, useState } from "react";
import { providersFor, type StreamKind } from "@/lib/stream";

export interface Episode {
  n: number;
  name: string;
  overview: string;
  still: string | null;
  air: string | null;
  runtime: number | null;
}

interface Props {
  kind: StreamKind;
  tmdb: string;
  imdb?: string | null;
  title: string;
  seasons?: number[];
  episodesBySeason?: Record<number, Episode[]>;
  initialSeason?: number;
  initialEpisode?: number;
}

export default function StreamPlayer({
  kind,
  tmdb,
  imdb,
  title,
  seasons = [],
  episodesBySeason = {},
  initialSeason = 1,
  initialEpisode = 1,
}: Props) {
  const [season, setSeason] = useState(initialSeason);
  const [episode, setEpisode] = useState(initialEpisode);
  const [active, setActive] = useState(0);

  const providers = useMemo(
    () => providersFor({ kind, tmdb, imdb, season, episode, title }),
    [kind, tmdb, imdb, season, episode, title]
  );

  const current = providers[active] ?? providers[0];
  const episodes = episodesBySeason[season] ?? [];

  const pickSeason = (next: number) => {
    setSeason(next);
    setEpisode(1);
    setActive(0);
  };

  const pickEpisode = (next: number) => {
    setEpisode(next);
    setActive(0);
  };

  return (
    <div className="space-y-4">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black ring-1 ring-white/10">
        {current ? (
          <iframe
            key={current.url}
            src={current.url}
            title={`${title} — ${current.provider.label}`}
            className="absolute inset-0 h-full w-full"
            allowFullScreen
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            referrerPolicy="origin"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-neutral-400">
            No source available for this title.
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {providers.map((p, i) => (
          <button
            key={p.provider.id}
            onClick={() => setActive(i)}
            className={
              "rounded-lg px-3 py-1.5 text-sm transition " +
              (i === active
                ? "bg-white text-black"
                : "bg-white/10 text-neutral-200 hover:bg-white/20")
            }
          >
            {p.provider.label}
          </button>
        ))}
        {current && (
          <a
            href={current.url}
            target="_blank"
            rel="noreferrer"
            className="ml-auto text-xs text-neutral-400 underline hover:text-neutral-200"
          >
            Open source
          </a>
        )}
      </div>

      {kind === "tv" && seasons.length > 0 && (
        <div className="space-y-3 rounded-xl border border-white/10 bg-neutral-900/60 p-3">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
              Season
            </p>
            <div className="flex flex-wrap gap-1.5">
              {seasons.map((s) => (
                <button
                  key={s}
                  onClick={() => pickSeason(s)}
                  className={
                    "min-w-9 rounded-lg px-2.5 py-1.5 text-sm font-medium transition " +
                    (s === season
                      ? "bg-white text-black"
                      : "bg-white/10 text-neutral-200 hover:bg-white/20")
                  }
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
              Episodes
            </p>
            <ul className="max-h-[26rem] space-y-1.5 overflow-y-auto pr-1">
              {episodes.map((ep) => {
                const selected = ep.n === episode;
                return (
                  <li key={ep.n}>
                    <button
                      onClick={() => pickEpisode(ep.n)}
                      className={
                        "flex w-full gap-3 rounded-lg p-2 text-left transition " +
                        (selected
                          ? "bg-white/15 ring-1 ring-white/40"
                          : "hover:bg-white/10")
                      }
                    >
                      <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-md bg-neutral-800">
                        {ep.still && (
                          <img
                            src={`https://image.tmdb.org/t/p/w300${ep.still}`}
                            alt={ep.name}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        )}
                        <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-neutral-100">
                          {season}x{String(ep.n).padStart(2, "0")}
                        </span>
                        {selected && (
                          <span className="absolute inset-0 ring-2 ring-inset ring-white/70" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 py-0.5">
                        <p className="truncate text-sm font-medium text-neutral-100">
                          {ep.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-neutral-500">
                          {[
                            ep.air,
                            ep.runtime ? `${ep.runtime}m` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {ep.overview && (
                          <p className="mt-1 line-clamp-2 text-xs leading-snug text-neutral-400">
                            {ep.overview}
                          </p>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
              {episodes.length === 0 && (
                <li className="py-6 text-center text-sm text-neutral-500">
                  No episodes for this season.
                </li>
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
