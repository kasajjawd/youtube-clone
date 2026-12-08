"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Heart, Plus, Sparkles, Trash2, Music2 } from "lucide-react";
import { totalTime } from "@/lib/music";
import { useMusic } from "@/components/music/MusicProvider";
import TrackList from "@/components/music/TrackList";

function LibraryInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const { liked, playlists, recent, createPlaylist, deletePlaylist, removeFromPlaylist, playList } = useMusic();
  const [tab, setTab] = useState<"playlists" | "liked" | "recent">(
    sp.get("tab") === "liked" ? "liked" : sp.get("tab") === "recent" ? "recent" : "playlists"
  );
  const [name, setName] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const t = sp.get("tab");
    if (t === "liked" || t === "recent") setTab(t);
  }, [sp]);

  const chip = (active: boolean) =>
    `px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
      active ? "bg-white text-black" : "glass-soft text-white/70 hover:text-white"
    }`;

  return (
    <div className="max-w-5xl mx-auto pb-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Your Library</h1>
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-1.5 text-xs font-semibold glass px-3 py-2 rounded-full hover:bg-white/10"
        >
          <Plus className="w-3.5 h-3.5" /> New playlist
        </button>
      </div>

      {open && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const pl = createPlaylist(name);
            setName("");
            setOpen(false);
            if (pl) setTab("playlists");
          }}
          className="glass rounded-xl p-2 mb-5 flex gap-2"
        >
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Give it a name"
            className="flex-1 bg-transparent px-2 text-sm focus:outline-none"
          />
          <button className="sj-accent-bg text-xs font-semibold px-3 py-1.5 rounded-lg">Create</button>
        </form>
      )}

      <div className="flex gap-2 mb-6">
        <button className={chip(tab === "playlists")} onClick={() => setTab("playlists")}>Playlists</button>
        <button className={chip(tab === "liked")} onClick={() => setTab("liked")}>Liked Songs</button>
        <button className={chip(tab === "recent")} onClick={() => setTab("recent")}>Recently played</button>
      </div>

      {tab === "playlists" && (
        <div className="space-y-3">
          {playlists.length === 0 && (
            <p className="text-sm text-white/40">No playlists yet. Create one, then add songs from any list.</p>
          )}
          {playlists.map((p) => (
            <div key={p.id} className="glass rounded-2xl p-4">
              <div className="flex items-center gap-3">
                <span className="w-12 h-12 rounded-xl bg-white/[0.07] grid place-items-center shrink-0">
                  <Sparkles className="w-5 h-5 text-white/50" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm truncate">{p.name}</p>
                  <p className="text-[11px] text-white/40">
                    {p.tracks.length} songs{p.tracks.length ? ` · ${totalTime(p.tracks)}` : ""}
                  </p>
                </div>
                <button
                  onClick={() => playList(p.tracks, 0)}
                  disabled={!p.tracks.length}
                  className="text-xs glass-soft px-3 py-1.5 rounded-full hover:bg-white/10 disabled:opacity-40"
                >
                  Play
                </button>
                <button
                  onClick={() => deletePlaylist(p.id)}
                  className="p-2 text-white/40 hover:text-red-400"
                  aria-label="Delete playlist"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              {p.tracks.length > 0 && (
                <div className="mt-3 border-t border-white/10 pt-3">
                  <TrackList
                    tracks={p.tracks}
                    showCover={false}
                    showIndex={false}
                    onRemove={(id) => removeFromPlaylist(p.id, id)}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "liked" && (
        <div>
          <div className="flex items-center gap-3 mb-5">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#9ef0c4] to-[#4ade80] grid place-items-center">
              <Heart className="w-7 h-7 fill-black text-black" />
            </div>
            <div>
              <p className="font-bold">Liked Songs</p>
              <p className="text-[11px] text-white/40">{liked.length} songs</p>
            </div>
            <button
              onClick={() => playList(liked, 0)}
              disabled={!liked.length}
              className="ml-auto text-xs glass-soft px-3 py-1.5 rounded-full hover:bg-white/10 disabled:opacity-40"
            >
              Play
            </button>
          </div>
          {liked.length ? <TrackList tracks={liked} /> : <p className="text-sm text-white/40">Tap the heart on any song.</p>}
        </div>
      )}

      {tab === "recent" && (
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-white/35 mb-3 flex items-center gap-1.5">
            <Music2 className="w-3 h-3" /> Last 50 plays
          </p>
          {recent.length ? <TrackList tracks={recent} /> : <p className="text-sm text-white/40">Nothing played yet.</p>}
        </div>
      )}

      <p className="text-[11px] text-white/25 mt-10">
        Library lives in this browser.{" "}
        <Link href="/" className="underline hover:text-white/50">
          Back to JewTube
        </Link>
      </p>
    </div>
  );
}

export default function LibraryPage() {
  return (
    <Suspense fallback={<p className="text-sm text-white/40">Loading…</p>}>
      <LibraryInner />
    </Suspense>
  );
}
