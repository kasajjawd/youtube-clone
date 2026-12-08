"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BadgeCheck, ChevronLeft, Play, Shuffle } from "lucide-react";
import { type MusicTrack } from "@/lib/music";
import { useMusic } from "@/components/music/MusicProvider";
import TrackList from "@/components/music/TrackList";
import PlaylistCard from "@/components/music/PlaylistCard";

export default function ArtistPage() {
  const params = useParams<{ name: string }>();
  const name = decodeURIComponent(String(params.name));
  const { playList, toggleShuffle, shuffle } = useMusic();
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetch(`/api/music?artist=${encodeURIComponent(name)}&limit=50`)
      .then((r) => r.json())
      .then((d) => alive && setTracks(d.tracks || []))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [name]);

  const cover = tracks[0]?.thumbnail;

  return (
    <div className="max-w-5xl mx-auto pb-10">
      <Link href="/music" className="inline-flex items-center gap-1 text-xs text-white/45 hover:text-white mb-5">
        <ChevronLeft className="w-3.5 h-3.5" /> Back
      </Link>

      <div className="relative rounded-3xl overflow-hidden mb-7 glass p-6 md:p-8 flex flex-col sm:flex-row items-start sm:items-end gap-5">
        {cover && (
          <div className="absolute inset-0 opacity-25">
            <img src={cover} alt="" className="w-full h-full object-cover" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
        <div className="relative w-32 h-32 rounded-full overflow-hidden bg-white/10 shrink-0 ring-1 ring-white/15">
          {cover && <img src={cover} alt="" className="w-full h-full object-cover" />}
        </div>
        <div className="relative min-w-0">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/60 mb-1 flex items-center gap-1">
            <BadgeCheck className="w-3.5 h-3.5" /> Verified artist
          </p>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-none">{name}</h1>
          <p className="text-xs text-white/50 mt-2">{tracks.length} tracks found</p>
        </div>
      </div>

      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => playList(tracks, 0)}
          disabled={!tracks.length}
          className="w-12 h-12 rounded-full bg-white text-black grid place-items-center hover:scale-105 transition disabled:opacity-50"
          aria-label="Play"
        >
          <Play className="w-5 h-5 fill-current ml-0.5" />
        </button>
        <button
          onClick={toggleShuffle}
          className={`p-2.5 rounded-full glass-soft ${shuffle ? "text-[#9ef0c4]" : "text-white/60"}`}
          aria-label="Shuffle"
        >
          <Shuffle className="w-4 h-4" />
        </button>
      </div>

      <h2 className="text-lg font-semibold mb-3">Popular</h2>
      {loading ? (
        <div className="space-y-2">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-white/[0.04] animate-pulse" />
          ))}
        </div>
      ) : (
        <TrackList tracks={tracks} />
      )}

      <h2 className="text-lg font-semibold mt-10 mb-3">Fans also like</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {Array.from(new Map(tracks.slice(5).map((t) => [t.artist, t])).values())
          .slice(0, 6)
          .map((t) => (
            <PlaylistCard
              key={t.artist}
              href={`/music/artist/${encodeURIComponent(t.artist)}`}
              name={t.artist}
              subtitle="Artist"
              art={t.thumbnail}
            />
          ))}
      </div>
    </div>
  );
}
