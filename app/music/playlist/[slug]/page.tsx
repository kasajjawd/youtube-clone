"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Clock3, Play, Shuffle } from "lucide-react";
import { EDITORIAL, totalTime, type MusicTrack } from "@/lib/music";
import { useMusic } from "@/components/music/MusicProvider";
import TrackList from "@/components/music/TrackList";

export default function PlaylistPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params.slug);
  const meta = EDITORIAL.find((p) => p.slug === slug);
  const { playList, toggleShuffle, shuffle } = useMusic();
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!meta) return;
    let alive = true;
    setLoading(true);
    fetch(`/api/music?playlist=${slug}&limit=50`)
      .then((r) => r.json())
      .then((d) => alive && setTracks(d.tracks || []))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [slug, meta]);

  if (!meta) return <p className="text-sm text-white/50">Playlist not found.</p>;

  return (
    <div className="max-w-5xl mx-auto pb-10">
      <Link href="/music" className="inline-flex items-center gap-1 text-xs text-white/45 hover:text-white mb-5">
        <ChevronLeft className="w-3.5 h-3.5" /> Back
      </Link>

      <div className="flex flex-col sm:flex-row items-start sm:items-end gap-5 mb-7">
        <div
          className="w-40 h-40 rounded-2xl shrink-0 shadow-2xl border border-white/10"
          style={{ background: meta.gradient }}
        />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/45 mb-2">Editorial playlist</p>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-none mb-3">{meta.name}</h1>
          <p className="text-sm text-white/50 max-w-lg">{meta.description}</p>
          <p className="text-[11px] text-white/35 mt-2 flex items-center gap-1.5">
            <Clock3 className="w-3 h-3" /> {tracks.length} songs · {totalTime(tracks)}
          </p>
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
