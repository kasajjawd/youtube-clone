"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EDITORIAL, GENRES, type MusicTrack } from "@/lib/music";
import TrackList from "@/components/music/TrackList";
import PlaylistCard from "@/components/music/PlaylistCard";

function Results() {
  const sp = useSearchParams();
  const q = sp.get("q") || "";
  const [tab, setTab] = useState<"songs" | "artists" | "playlists">("songs");
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q) return;
    const ctrl = new AbortController();
    setLoading(true);
    fetch(`/api/music?q=${encodeURIComponent(q)}&limit=60`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => setTracks(d.tracks || []))
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [q]);

  const artists = Array.from(new Map(tracks.map((t) => [t.artist, t])).values()).slice(0, 12);
  const plMatch = [...EDITORIAL, ...GENRES.map((g) => ({ ...g, description: "Genre station", slug: g.slug }))].filter(
    (p) => p.name.toLowerCase().includes(q.toLowerCase()) || !q
  );

  const chip = (active: boolean) =>
    `px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
      active ? "bg-white text-black" : "glass-soft text-white/70 hover:text-white"
    }`;

  if (!q) {
    return (
      <div className="max-w-6xl mx-auto">
        <h1 className="text-xl font-bold mb-4">Browse all</h1>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {GENRES.map((g) => (
            <Link
              key={g.slug}
              href={`/music/genre/${g.slug}`}
              className="relative h-24 rounded-xl overflow-hidden p-3 flex items-end font-semibold text-sm"
              style={{ background: g.gradient }}
            >
              <span className="absolute inset-0 bg-black/20" />
              <span className="relative">{g.name}</span>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        <button className={chip(tab === "songs")} onClick={() => setTab("songs")}>Songs</button>
        <button className={chip(tab === "artists")} onClick={() => setTab("artists")}>Artists</button>
        <button className={chip(tab === "playlists")} onClick={() => setTab("playlists")}>Playlists</button>
      </div>

      {loading && <p className="text-sm text-white/40">Searching…</p>}

      {!loading && tab === "songs" && (
        tracks.length ? <TrackList tracks={tracks} /> : <p className="text-sm text-white/40">Nothing found for “{q}”.</p>
      )}

      {!loading && tab === "artists" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {artists.map((a) => (
            <Link
              key={a.artist}
              href={`/music/artist/${encodeURIComponent(a.artist)}`}
              className="glass glass-hover rounded-2xl p-3 text-center"
            >
              <img src={a.thumbnail} alt="" className="w-full aspect-square object-cover rounded-full mb-3" />
              <p className="text-xs font-semibold truncate">{a.artist}</p>
              <p className="text-[10px] text-white/40">Artist</p>
            </Link>
          ))}
          {!artists.length && <p className="text-sm text-white/40">No artists.</p>}
        </div>
      )}

      {!loading && tab === "playlists" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {plMatch.map((p) => (
            <PlaylistCard
              key={p.slug}
              href={`/music/${"description" in p && p.description === "Genre station" ? "genre" : "playlist"}/${p.slug}`}
              name={p.name}
              subtitle={p.description}
              gradient={p.gradient}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<p className="text-sm text-white/40">Loading…</p>}>
      <Results />
    </Suspense>
  );
}
