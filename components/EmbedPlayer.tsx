"use client";

import { useEffect, useMemo, useState } from "react";

export interface PlayerSource {
  id: string;
  label: string;
  url: string;
}

interface Props {
  title: string;
  sources: PlayerSource[];
  videoId?: string | null;
  className?: string;
}

type Mode = "stream" | "youtube";

export default function EmbedPlayer({ title, sources, videoId, className = "" }: Props) {
  const [mode, setMode] = useState<Mode>("stream");
  const [idx, setIdx] = useState(0);
  const [frameKey, setFrameKey] = useState(0);

  useEffect(() => {
    setIdx(0);
    setMode("stream");
    setFrameKey((k) => k + 1);
  }, [title, sources]);

  const active = useMemo(() => sources[idx], [sources, idx]);
  const src =
    mode === "youtube" && videoId
      ? `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&autoplay=1`
      : active?.url;

  if (!sources.length && !videoId) {
    return (
      <div
        className={`aspect-video bg-zinc-900 rounded-xl flex items-center justify-center text-sm text-zinc-500 ${className}`}
      >
        No playable source for this title.
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        {sources.length > 0 && (
          <button
            type="button"
            onClick={() => setMode("stream")}
            className={`text-xs font-semibold px-3 py-1.5 rounded-full transition ${
              mode === "stream"
                ? "bg-emerald-600 text-white"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            Stream
          </button>
        )}
        {videoId && (
          <button
            type="button"
            onClick={() => setMode("youtube")}
            className={`text-xs font-semibold px-3 py-1.5 rounded-full transition ${
              mode === "youtube"
                ? "bg-white text-black"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            YouTube
          </button>
        )}

        {mode === "stream" && sources.length > 1 && (
          <div className="flex flex-wrap gap-1.5 ml-1">
            {sources.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIdx(i)}
                className={`text-[11px] px-2.5 py-1 rounded-md transition ${
                  i === idx
                    ? "bg-zinc-100 text-black font-semibold"
                    : "bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="aspect-video bg-black rounded-xl overflow-hidden relative">
        {src ? (
          <iframe
            key={`${src}-${frameKey}`}
            src={src}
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
          Server: {active.label}
          {sources.length > 1 ? " — switch server if this one spins." : ""}
        </p>
      )}
    </div>
  );
}
