"use client";

import { useMemo, useState } from "react";
import { providersFor, type StreamKind } from "@/lib/stream";

interface Props {
  kind: StreamKind;
  tmdb: string;
  imdb?: string | null;
  title: string;
  seasons?: number[];
  episodesPerSeason?: Record<number, number>;
  initialSeason?: number;
  initialEpisode?: number;
}

export default function StreamPlayer({
  kind,
  tmdb,
  imdb,
  title,
  seasons = [],
  episodesPerSeason = {},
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
  const episodeCount = episodesPerSeason[season] ?? 0;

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
              Episode
            </p>
            <div className="grid max-h-56 grid-cols-6 gap-1.5 overflow-y-auto sm:grid-cols-10 md:grid-cols-12">
              {Array.from({ length: episodeCount }, (_, i) => i + 1).map((ep) => (
                <button
                  key={ep}
                  onClick={() => pickEpisode(ep)}
                  className={
                    "aspect-square rounded-lg text-sm font-medium transition " +
                    (ep === episode
                      ? "bg-white text-black"
                      : "bg-white/10 text-neutral-200 hover:bg-white/20")
                  }
                >
                  {ep}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
