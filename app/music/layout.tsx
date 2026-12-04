"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Disc3, Home, Library, Plus, Search, Sparkles } from "lucide-react";
import MusicProvider, { useMusic } from "@/components/music/MusicProvider";
import PlayerBar from "@/components/music/PlayerBar";
import NowPlaying from "@/components/music/NowPlaying";

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { playlists, createPlaylist } = useMusic();
  const [term, setTerm] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  const nav = (href: string, active: boolean) =>
    `flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition ${
      active ? "bg-white/10 text-white font-semibold" : "text-white/60 hover:text-white hover:bg-white/5"
    }`;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) return;
    router.push(`/music/search?q=${encodeURIComponent(term.trim())}`);
  };

  return (
    <div className="-m-4 md:-m-6 relative min-h-screen bg-[#06070a] text-white overflow-hidden pb-32">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="sj-orb w-[42vw] h-[42vw] -top-32 -left-20 bg-[#4ade80]/20" />
        <div
          className="sj-orb w-[36vw] h-[36vw] top-1/3 right-[-8vw] bg-[#60a5fa]/20"
          style={{ animationDelay: "-7s" }}
        />
        <div
          className="sj-orb w-[28vw] h-[28vw] bottom-0 left-1/3 bg-[#a78bfa]/15"
          style={{ animationDelay: "-14s" }}
        />
      </div>

      <div className="relative flex min-h-screen">
        <aside className="hidden lg:flex flex-col w-60 shrink-0 p-3 gap-1 border-r border-white/[0.06]">
          <Link href="/music" className="flex items-center gap-2 px-2 py-3 mb-1">
            <span className="w-8 h-8 rounded-xl sj-accent-bg grid place-items-center">
              <Disc3 className="w-4 h-4" />
            </span>
            <span className="font-bold text-lg tracking-tight sj-accent-text">Spotijew</span>
          </Link>

          <Link href="/music" className={nav("/music", pathname === "/music")}>
            <Home className="w-4 h-4" /> Home
          </Link>
          <Link href="/music/search" className={nav("/music/search", pathname.startsWith("/music/search"))}>
            <Search className="w-4 h-4" /> Search
          </Link>
          <Link href="/music/library" className={nav("/music/library", pathname.startsWith("/music/library"))}>
            <Library className="w-4 h-4" /> Your Library
          </Link>

          <div className="my-3 border-t border-white/[0.06]" />

          <div className="flex items-center justify-between px-3 pb-1">
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">Playlists</p>
            <button
              onClick={() => setCreating((c) => !c)}
              aria-label="New playlist"
              className="p-1 rounded-md hover:bg-white/10 text-white/45"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {creating && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const pl = createPlaylist(name);
                setName("");
                setCreating(false);
                if (pl) router.push(`/music/library`);
              }}
              className="px-2 pb-2"
            >
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Playlist name"
                className="w-full glass rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-white/30"
              />
            </form>
          )}

          <div className="overflow-y-auto sj-scroll">
            {playlists.map((p) => (
              <button
                key={p.id}
                onClick={() => router.push("/music/library")}
                className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs text-white/60 hover:text-white hover:bg-white/5 text-left"
              >
                <span className="w-6 h-6 rounded-md bg-white/[0.07] grid place-items-center shrink-0">
                  <Sparkles className="w-3 h-3" />
                </span>
                <span className="truncate">{p.name}</span>
              </button>
            ))}
          </div>
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 glass-soft border-b border-white/[0.06]">
            <div className="flex items-center gap-3 px-4 py-3">
              <Link href="/music" className="lg:hidden flex items-center gap-1.5 font-bold sj-accent-text">
                <Disc3 className="w-4 h-4" /> Spotijew
              </Link>
              <form onSubmit={submit} className="flex-1 max-w-md ml-auto lg:ml-0">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
                  <input
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                    placeholder="Songs, artists, moods…"
                    className="w-full glass rounded-full pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-white/25 placeholder:text-white/30"
                  />
                </div>
              </form>
              <nav className="lg:hidden flex items-center gap-1 text-xs">
                <Link href="/music" className="px-2 py-1 rounded-md hover:bg-white/10">
                  <Home className="w-4 h-4" />
                </Link>
                <Link href="/music/library" className="px-2 py-1 rounded-md hover:bg-white/10">
                  <Library className="w-4 h-4" />
                </Link>
              </nav>
            </div>
          </header>

          <div className="flex-1 px-4 md:px-8 py-6">{children}</div>
        </div>
      </div>

      <PlayerBar />
      <NowPlaying />
    </div>
  );
}

export default function MusicLayout({ children }: { children: React.ReactNode }) {
  return (
    <MusicProvider>
      <Shell>{children}</Shell>
    </MusicProvider>
  );
}
