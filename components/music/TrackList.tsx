"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, ListPlus, Pause, Play, Plus, Check, Music2 } from "lucide-react";
import { formatTime, type MusicTrack } from "@/lib/music";
import { useMusic } from "./MusicProvider";

export default function TrackList({
  tracks,
  showCover = true,
  showIndex = true,
  onRemove,
}: {
  tracks: MusicTrack[];
  showCover?: boolean;
  showIndex?: boolean;
  onRemove?: (id: string) => void;
}) {
  const { playTrack, current, playing, toggle, isLiked, toggleLike, playlists, addToPlaylist, createPlaylist } =
    useMusic();
  const [menu, setMenu] = useState<string | null>(null);

  if (!tracks.length) {
    return (
      <p className="text-sm text-white/40 py-10 text-center">
        Nothing here yet — search for something and hit the plus.
      </p>
    );
  }

  return (
    <div className="flex flex-col">
      {tracks.map((track, i) => {
        const active = current?.id === track.id;
        return (
          <div
            key={track.id}
            className={`sj-row group grid grid-cols-[28px_1fr_auto] items-center gap-3 rounded-xl px-2 py-2 ${
              active ? "bg-white/[0.07]" : "hover:bg-white/[0.05]"
            }`}
          >
            <div className="relative w-7 h-7 grid place-items-center">
              {showIndex && !active && (
                <span className="text-[11px] text-white/35 group-hover:hidden">{i + 1}</span>
              )}
              {showIndex && active && playing && <Music2 className="w-3.5 h-3.5 sj-accent-text" />}
              {showIndex && active && !playing && <span className="text-[11px] text-white/60">{i + 1}</span>}
              <button
                onClick={() => (active ? toggle() : playTrack(track, tracks))}
                aria-label={active && playing ? "Pause" : `Play ${track.title}`}
                className={`absolute inset-0 grid place-items-center ${
                  active ? "flex" : "hidden group-hover:grid"
                }`}
              >
                {active && playing ? (
                  <Pause className="w-3.5 h-3.5 fill-white" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-white" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-3 min-w-0">
              {showCover && (
                <img
                  src={track.thumbnail}
                  alt=""
                  className="w-10 h-10 rounded-lg object-cover shrink-0 bg-white/5"
                  loading="lazy"
                />
              )}
              <div className="min-w-0">
                <p className={`text-sm truncate ${active ? "text-[#9ef0c4]" : "text-white"}`}>
                  {track.title}
                </p>
                <Link
                  href={`/music/artist/${encodeURIComponent(track.artist)}`}
                  className="text-[11px] text-white/45 hover:text-white/80 hover:underline truncate block"
                >
                  {track.artist}
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => toggleLike(track)}
                aria-label="Like"
                className={`p-1.5 rounded-full hover:bg-white/10 ${
                  isLiked(track.id) ? "text-[#9ef0c4]" : "text-white/40 opacity-0 group-hover:opacity-100"
                }`}
              >
                <Heart className={`w-4 h-4 ${isLiked(track.id) ? "fill-current" : ""}`} />
              </button>

              <div className="relative">
                <button
                  onClick={() => setMenu(menu === track.id ? null : track.id)}
                  aria-label="Add to playlist"
                  className="p-1.5 rounded-full hover:bg-white/10 text-white/40 opacity-0 group-hover:opacity-100"
                >
                  <ListPlus className="w-4 h-4" />
                </button>
                {menu === track.id && (
                  <>
                    <div className="fixed inset-0 z-20" onClick={() => setMenu(null)} />
                    <div className="absolute right-0 bottom-9 z-30 w-56 glass rounded-xl p-1.5 shadow-2xl">
                      <button
                        onClick={() => {
                          const name = window.prompt("New playlist name");
                          if (!name) return;
                          const pl = createPlaylist(name);
                          if (pl) addToPlaylist(pl.id, track);
                          setMenu(null);
                        }}
                        className="w-full flex items-center gap-2 text-left text-xs px-2.5 py-2 rounded-lg hover:bg-white/10"
                      >
                        <Plus className="w-3.5 h-3.5" /> New playlist
                      </button>
                      <div className="my-1 border-t border-white/10" />
                      {playlists.length === 0 && (
                        <p className="text-[11px] text-white/35 px-2.5 py-2">No playlists yet</p>
                      )}
                      <div className="max-h-52 overflow-y-auto sj-scroll">
                        {playlists.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => {
                              addToPlaylist(p.id, track);
                              setMenu(null);
                            }}
                            className="w-full flex items-center justify-between gap-2 text-left text-xs px-2.5 py-2 rounded-lg hover:bg-white/10"
                          >
                            <span className="truncate">{p.name}</span>
                            {p.tracks.some((t) => t.id === track.id) && (
                              <Check className="w-3.5 h-3.5 text-[#9ef0c4] shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {onRemove && (
                <button
                  onClick={() => onRemove(track.id)}
                  className="text-[11px] text-white/35 hover:text-white px-1.5"
                >
                  Remove
                </button>
              )}

              <span className="text-[11px] text-white/35 tabular-nums w-10 text-right">
                {track.durationText || formatTime(track.duration)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
