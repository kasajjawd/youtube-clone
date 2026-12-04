"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Clock3, Play } from "lucide-react";
import { EDITORIAL, GENRES, greeting, type MusicTrack } from "@/lib/music";
import { useMusic } from "@/components/music/MusicProvider";
import PlaylistCard from "@/components/music/PlaylistCard";
import TrackList from "@/components/music/TrackList";

export default function MusicHome() {
  const { recent, playList, liked } = useMusic();
  const [trending, setTrending] = useState<MusicTrack[]>([]);
  const [fresh, setFresh] = useState<MusicTrack[]>([]);

  useEffect(() => {
    let alive = true;
    fetch("/api/music?q=trending%20songs%20this%20week&limit=10")
      .then((r) => r.json())
      .then((d) => alive && setTrending(d.tracks || []))
      .catch(() => {});
    fetch("/api/music?q=new%20music%20releases&limit=10")
      .then((r) => r.json())
      .then((d) => alive && setFresh(d.tracks || []))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const quick = [
    ...(liked.length ? [{ href: "/music/library?tab=liked", name: "Liked Songs", gradient: "linear-gradient(135deg,#9ef0c4,#4ade80)" }] : []),
    ...EDITORIAL.slice(0, 5).map((p) => ({ href: `/music/playlist/${p.slug}`, name: p.name, gradient: p.gradient })),
  ];

  return (
    <div className="max-w-6xl mx-auto pb-10">
      <h1 className="text-2xl md:text-3xl font-bold tracking-tight mb-1">{greeting()}</h1>
      <p className="text-sm text-white/40 mb-6">No ads. No algorithm nagging. Just press play.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mb-10">
        {quick.map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="group glass glass-hover rounded-xl flex items-center gap-3 pr-2 overflow-hidden"
          >
            <span className="w-14 h-14 shrink-0" style={{ background: q.gradient }} />
            <span className="text-sm font-semibold truncate flex-1">{q.name}</span>
            <span className="w-8 h-8 rounded-full sj-accent-bg grid place-items-center opacity-0 group-hover:opacity-100 transition shrink-0">
              <Play className="w-3.5 h-3.5 fill-current" />
            </span>
          </Link>
        ))}
      </div>

      {recent.length > 0 && (
        <section className="mb-10">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Clock3 className="w-4 h-4 text-white/40" /> Jump back in
            </h2>
            <button
              onClick={() => playList(recent, 0)}
              className="text-xs text-white/45 hover:text-white"
            >
              Play all
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {recent.slice(0, 5).map((t) => (
              <PlaylistCard
                key={t.id}
                href={`/music/artist/${encodeURIComponent(t.artist)}`}
                name={t.title}
                subtitle={t.artist}
                art={t.thumbnail}
              />
            ))}
          </div>
        </section>
      )}

      <section className="mb-10">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Trending right now</h2>
          <Link href="/music/search?q=top%20hits" className="text-xs text-white/45 hover:text-white flex items-center gap-1">
            More <ChevronRight className="w-3 h-3" />
          </Link>
        </div>
        {trending.length ? (
          <TrackList tracks={trending} />
        ) : (
          <div className="space-y-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-14 rounded-xl bg-white/[0.04] animate-pulse" />
            ))}
          </div>
        )}
      </section>

      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-3">Made for you</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {EDITORIAL.map((p) => (
            <PlaylistCard
              key={p.slug}
              href={`/music/playlist/${p.slug}`}
              name={p.name}
              subtitle={p.description}
              gradient={p.gradient}
            />
          ))}
        </div>
      </section>

      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-3">Browse by genre</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {GENRES.map((g) => (
            <Link
              key={g.slug}
              href={`/music/genre/${g.slug}`}
              className="relative h-24 rounded-xl overflow-hidden p-3 flex items-end font-semibold text-sm"
              style={{ background: g.gradient }}
            >
              <span className="absolute inset-0 bg-black/20" />
              <span className="relative drop-shadow">{g.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Fresh finds</h2>
        {fresh.length ? (
          <TrackList tracks={fresh} />
        ) : (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-14 rounded-xl bg-white/[0.04] animate-pulse" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
