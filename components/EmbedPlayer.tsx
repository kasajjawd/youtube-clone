"use client";

import { useEffect, useMemo, useState } from "react";
import { providersFor, type StreamTarget } from "@/lib/stream";

type Mode = "youtube" | "stream";

interface Props {
  /** YouTube video id — enables the YouTube source tab */
  videoId?: string | null;
  title: string;
  /** When set, enables pirate embed providers (vidsrc etc.) */
  stream?: StreamTarget | null;
  /** Prefer stream over youtube when both exist */
  preferStream?: boolean;
  className?: string;
}

export default function EmbedPlayer({
  videoId,
  title,
  stream,
  preferStream = true,
  className = "",
}: Props) {
  const streamList = useMemo(() => (stream ? providersFor(stream) : []), [stream]);
  const hasYt = Boolean(videoId);
  const hasStream = streamList.length > 0;

  const initialMode: Mode =
    preferStream && hasStream ? "stream" : hasYt ? "youtube" : hasStream ? "stream" : "youtube";

  const [mode, setMode] = useState<Mode>(initialMode);
  const [providerIdx, setProviderIdx] = useState(0);

  // Reset when the target changes (new episode / movie)
  useEffect(() => {
    setMode(preferStream && hasStream ? "stream" : hasYt ? "youtube" : "stream");
    setProviderIdx(0);
  }, [videoId, stream?.imdb, stream?.tmdb, stream?.season, stream?.episode, preferStream, hasStream, hasYt]);

  const active = streamList[providerIdx] || streamList[0];
  const iframeSrc =
    mode === "youtube" && videoId
      ? `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&autoplay=1`
      : active?.url || "";

  if (!hasYt && !hasStream) {
    return (
      <div className={`aspect-video bg-zinc-900 rounded-xl flex items-center justify-center text-sm text-zinc-500 ${className}`}>
        No playable source for this title.
      </div>
    );
  }

  return (
    <div className={className}>
      {(hasYt && hasStream) || streamList.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {hasYt && (
            <button
              type="button"
              onClick={() => setMode("youtube")}
              className={`text-xs font-medium px-3 py-1.5 rounded-full transition ${
                mode === "youtube" ? "bg-white text-black" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              YouTube
            </button>
          )}
          {hasStream && (
            <button
              type="button"
              onClick={() => setMode("stream")}
              className={`text-xs font-medium px-3 py-1.5 rounded-full transition ${
                mode === "stream" ? "bg-emerald-600 text-white" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              Stream
            </button>
          )}
          {mode === "stream" && streamList.length > 1 && (
            <div className="flex flex-wrap gap-1.5 ml-1">
              {streamList.map((s, i) => (
                <button
                  key={s.provider.id}
                  type="button"
                  onClick={() => setProviderIdx(i)}
                  className={`text-[11px] px-2.5 py-1 rounded-md transition ${
                    i === providerIdx
                      ? "bg-zinc-100 text-black font-semibold"
                      : "bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700"
                  }`}
                >
                  {s.provider.label}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      <div className="aspect-video bg-black rounded-xl overflow-hidden relative">
        {iframeSrc ? (
          <iframe
            key={iframeSrc}
            src={iframeSrc}
            title={title}
            className="w-full h-full"
            allowFullScreen
            allow="fullscreen; autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="origin"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-zinc-500">
            Provider unavailable for this title.
          </div>
        )}
      </div>

      {mode === "stream" && active && (
        <p className="text-[11px] text-zinc-500 mt-1.5">
          Source: {active.provider.label}
          {streamList.length > 1 ? " — switch if the player fails to load." : ""}
        </p>
      )}
    </div>
  );
}
