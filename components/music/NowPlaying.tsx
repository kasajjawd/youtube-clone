"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, Heart, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useMusic } from "./MusicProvider";

export default function NowPlaying() {
  const {
    current,
    expanded,
    setExpanded,
    playing,
    toggle,
    next,
    prev,
    isLiked,
    toggleLike,
    queue,
    index,
    playQueueAt,
    clearQueue,
  } = useMusic();

  const [lyrics, setLyrics] = useState<string>("");
  const [state, setState] = useState<"idle" | "loading" | "empty" | "done">("idle");

  useEffect(() => {
    if (!expanded || !current) return;
    let alive = true;
    setState("loading");
    setLyrics("");
    fetch(
      `/api/lyrics?title=${encodeURIComponent(current.title)}&artist=${encodeURIComponent(current.artist)}`
    )
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        if (d.lyrics) {
          setLyrics(d.lyrics);
          setState("done");
        } else setState("empty");
      })
      .catch(() => alive && setState("empty"));
    return () => {
      alive = false;
    };
  }, [expanded, current?.id, current?.title, current?.artist]);

  if (!expanded || !current) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#06070a]/95 backdrop-blur-2xl overflow-y-auto sj-scroll">
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage: `url(${current.thumbnail})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "blur(80px) saturate(140%)",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/70 to-[#06070a]" />

      <div className="relative max-w-5xl mx-auto px-5 py-6 min-h-full flex flex-col">
        <button
          onClick={() => setExpanded(false)}
          className="self-start flex items-center gap-1.5 text-xs text-white/60 hover:text-white glass-soft rounded-full px-3 py-1.5"
        >
          <ChevronDown className="w-3.5 h-3.5" /> Close
        </button>

        <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-start mt-8 flex-1">
          <div>
            <img
              src={current.thumbnail.replace("mqdefault", "hqdefault")}
              alt=""
              className="w-full max-w-sm rounded-2xl shadow-2xl object-cover aspect-video"
            />
            <h1 className="text-2xl md:text-3xl font-bold mt-6 leading-tight">{current.title}</h1>
            <Link
              href={`/music/artist/${encodeURIComponent(current.artist)}`}
              className="text-white/55 hover:underline text-sm"
            >
              {current.artist}
            </Link>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={toggle}
                className="w-14 h-14 rounded-full bg-white text-black grid place-items-center hover:scale-105 transition"
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
              </button>
              <button onClick={prev} className="p-3 rounded-full glass-soft" aria-label="Previous">
                <SkipBack className="w-5 h-5 fill-white" />
              </button>
              <button onClick={next} className="p-3 rounded-full glass-soft" aria-label="Next">
                <SkipForward className="w-5 h-5 fill-white" />
              </button>
              <button
                onClick={() => toggleLike(current)}
                className={`p-3 rounded-full glass-soft ${isLiked(current.id) ? "text-[#9ef0c4]" : ""}`}
                aria-label="Like"
              >
                <Heart className={`w-5 h-5 ${isLiked(current.id) ? "fill-current" : ""}`} />
              </button>
            </div>
          </div>

          <div className="min-h-[240px]">
            <p className="text-[11px] uppercase tracking-[0.18em] text-white/40 mb-4">Lyrics</p>
            {state === "loading" && <p className="text-sm text-white/40">Loading lyrics…</p>}
            {state === "empty" && (
              <p className="text-sm text-white/40">
                No lyrics found for this one. Still a banger.
              </p>
            )}
            {state === "done" && (
              <div className="text-[15px] leading-8 text-white/80 whitespace-pre-line pb-6">{lyrics}</div>
            )}

            <div className="mt-8">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] uppercase tracking-[0.18em] text-white/40">Up next</p>
                <button onClick={clearQueue} className="text-[11px] text-white/40 hover:text-white">
                  Clear
                </button>
              </div>
              <div className="space-y-1">
                {queue.slice(index + 1, index + 7).map((t, i) => (
                  <button
                    key={t.id}
                    onClick={() => playQueueAt(index + 1 + i)}
                    className="w-full flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-white/5 text-left"
                  >
                    <img src={t.thumbnail} alt="" className="w-8 h-8 rounded object-cover" />
                    <span className="min-w-0">
                      <span className="text-xs block truncate">{t.title}</span>
                      <span className="text-[10px] text-white/40 block truncate">{t.artist}</span>
                    </span>
                  </button>
                ))}
                {queue.length <= index + 1 && (
                  <p className="text-[11px] text-white/35">Queue is empty.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
