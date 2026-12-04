"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Play, Shuffle } from "lucide-react";
import { GENRES, type MusicTrack } from "@/lib/music";
import { useMusic } from "@/components/music/MusicProvider";
import TrackList from "@/components/music/TrackList";

export default function GenrePage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params.slug);
  const genre = GENRES.find((g) => g.slug === slug);
  const { playList, toggleShuffle, shuffle } = useMusic();
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!genre) return;
    let alive = true;
    setLoading(true);
    fetch(`/api/music?genre=${slug}&limit=50`)
      .then((r) => r.json())
      .then((d) => alive && setTracks(d.tracks || []))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [slug, genre]);

  if (!genre) return <p className="text-sm text-white/50">Genre not found.</p>;

  return (
    <div className="max-w-5xl mx-auto pb-10">
      <Link href="/music" className="inline-flex items-center gap-1 text-xs text-white/45 hover:text-white mb-5">
        <ChevronLeft className="w-3.5 h-3.5" /> Back
      </Link>

      <div
        className="rounded-3xl p-7 md:p-10 mb-7 relative overflow-hidden"
        style={{ background: genre.gradient }}
      >
        <div className="absolute inset-0 bg-black/25" />
        <div className="relative">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/70 mb-2">Genre station</p>
          <h1 className="text-4xl md:text-6xl font-black tracking-tight drop-shadow">{genre.name}</h1>
          <p className="text-sm text-white/70 mt-2">{tracks.length || "…"} songs, refreshed continuously.</p>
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

      {loading ? (
        <div className="space-y-2">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-white/[0.04] animate-pulse" />
          ))}
        </div>
      ) : (
        <TrackList tracks={tracks} />
      )}
    </div>
  );
}
