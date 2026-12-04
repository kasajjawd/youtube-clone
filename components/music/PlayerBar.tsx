"use client";

import Link from "next/link";
import {
  Heart,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  ListMusic,
} from "lucide-react";
import { formatTime } from "@/lib/music";
import { useMusic } from "./MusicProvider";

export default function PlayerBar() {
  const {
    current,
    playing,
    progress,
    duration,
    volume,
    muted,
    shuffle,
    repeat,
    toggle,
    next,
    prev,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    isLiked,
    toggleLike,
    setExpanded,
  } = useMusic();

  if (!current) return null;

  const pct = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;
  const RepeatIcon = repeat === "one" ? Repeat1 : Repeat;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 px-2 pb-2 md:px-4 md:pb-4 pointer-events-none">
      <div className="pointer-events-auto glass rounded-2xl md:rounded-3xl px-3 py-2 md:px-4 md:py-3 max-w-6xl mx-auto">
        <div className="grid grid-cols-[1fr_auto] md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
          {/* now playing */}
          <div className="flex items-center gap-3 min-w-0">
            <img src={current.thumbnail} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0" />
            <div className="min-w-0">
              <p className="text-xs md:text-sm font-semibold truncate">{current.title}</p>
              <Link
                href={`/music/artist/${encodeURIComponent(current.artist)}`}
                className="text-[11px] text-white/45 truncate hover:underline block"
              >
                {current.artist}
              </Link>
            </div>
            <button
              onClick={() => toggleLike(current)}
              aria-label="Like"
              className={`p-1.5 rounded-full hover:bg-white/10 shrink-0 ${
                isLiked(current.id) ? "text-[#9ef0c4]" : "text-white/40"
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked(current.id) ? "fill-current" : ""}`} />
            </button>
          </div>

          {/* transport */}
          <div className="flex flex-col items-center gap-1 md:w-[min(46vw,520px)]">
            <div className="flex items-center gap-2 md:gap-3">
              <button
                onClick={toggleShuffle}
                aria-label="Shuffle"
                className={`hidden sm:grid place-items-center p-1.5 rounded-full hover:bg-white/10 ${
                  shuffle ? "text-[#9ef0c4]" : "text-white/45"
                }`}
              >
                <Shuffle className="w-4 h-4" />
              </button>
              <button onClick={prev} aria-label="Previous" className="p-1.5 rounded-full hover:bg-white/10">
                <SkipBack className="w-4 h-4 fill-white" />
              </button>
              <button
                onClick={toggle}
                aria-label={playing ? "Pause" : "Play"}
                className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-white text-black grid place-items-center hover:scale-105 transition"
              >
                {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
              </button>
              <button onClick={next} aria-label="Next" className="p-1.5 rounded-full hover:bg-white/10">
                <SkipForward className="w-4 h-4 fill-white" />
              </button>
              <button
                onClick={cycleRepeat}
                aria-label="Repeat"
                className={`hidden sm:grid place-items-center p-1.5 rounded-full hover:bg-white/10 ${
                  repeat !== "off" ? "text-[#9ef0c4]" : "text-white/45"
                }`}
              >
                <RepeatIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2 w-full text-[10px] text-white/40 tabular-nums">
              <span className="w-8 text-right">{formatTime(progress)}</span>
              <div className="sj-range-wrap flex-1 relative flex items-center">
                <div className="absolute inset-x-0 h-1 rounded-full bg-white/15" />
                <div
                  className="absolute h-1 rounded-full sj-accent-bg"
                  style={{ width: `${pct}%` }}
                />
                <input
                  type="range"
                  min={0}
                  max={duration || 0}
                  step={1}
                  value={Math.min(progress, duration || 0)}
                  onChange={(e) => seek(Number(e.target.value))}
                  className="sj-range w-full relative z-10"
                  aria-label="Seek"
                />
              </div>
              <span className="w-8">{formatTime(duration)}</span>
            </div>
          </div>

          {/* right cluster */}
          <div className="hidden md:flex items-center justify-end gap-1.5">
            <button
              onClick={() => setExpanded(true)}
              aria-label="Now playing"
              className="p-1.5 rounded-full hover:bg-white/10 text-white/50"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button aria-label="Queue" className="p-1.5 rounded-full hover:bg-white/10 text-white/50">
              <ListMusic className="w-4 h-4" />
            </button>
            <button onClick={toggleMute} aria-label="Mute" className="p-1.5 rounded-full hover:bg-white/10 text-white/50">
              {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="sj-range w-20"
              aria-label="Volume"
            />
          </div>
        </div>

        {/* mobile progress */}
        <div className="md:hidden mt-2 flex items-center gap-2 text-[10px] text-white/40">
          <span>{formatTime(progress)}</span>
          <div className="flex-1 h-1 rounded-full bg-white/15 overflow-hidden">
            <div className="h-full sj-accent-bg" style={{ width: `${pct}%` }} />
          </div>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
}
