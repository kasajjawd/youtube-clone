"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MusicTrack, Playlist } from "@/lib/music";

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

type Repeat = "off" | "all" | "one";

const KEYS = {
  liked: "jewtube_music_liked",
  playlists: "jewtube_music_playlists",
  recent: "jewtube_music_recent",
  prefs: "jewtube_music_prefs",
};

interface MusicContext {
  queue: MusicTrack[];
  current: MusicTrack | null;
  index: number;
  playing: boolean;
  progress: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: Repeat;
  liked: MusicTrack[];
  playlists: Playlist[];
  recent: MusicTrack[];
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  playTrack: (track: MusicTrack, list?: MusicTrack[]) => void;
  playList: (list: MusicTrack[], start?: number) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (sec: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleLike: (track: MusicTrack) => void;
  isLiked: (id: string) => boolean;
  createPlaylist: (name: string) => Playlist | null;
  addToPlaylist: (id: string, track: MusicTrack) => void;
  removeFromPlaylist: (id: string, trackId: string) => void;
  deletePlaylist: (id: string) => void;
  playQueueAt: (i: number) => void;
  clearQueue: () => void;
}

const Ctx = createContext<MusicContext | null>(null);

export function useMusic(): MusicContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useMusic must be used inside <MusicProvider>");
  return ctx;
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota */
  }
}

export default function MusicProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<MusicTrack[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.75);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<Repeat>("off");
  const [liked, setLiked] = useState<MusicTrack[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [recent, setRecent] = useState<MusicTrack[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [ready, setReady] = useState(false);

  const playerRef = useRef<any>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pendingRef = useRef<string | null>(null);
  const stateRef = useRef({ queue, index, shuffle, repeat });

  const current = queue[index] ?? null;

  stateRef.current = { queue, index, shuffle, repeat };

  // ---- hydrate ----
  useEffect(() => {
    setLiked(read<MusicTrack[]>(KEYS.liked, []));
    setPlaylists(read<Playlist[]>(KEYS.playlists, []));
    setRecent(read<MusicTrack[]>(KEYS.recent, []));
    const prefs = read<{ volume?: number; shuffle?: boolean; repeat?: Repeat }>(KEYS.prefs, {});
    if (typeof prefs.volume === "number") setVolumeState(prefs.volume);
    if (prefs.shuffle) setShuffle(true);
    if (prefs.repeat) setRepeat(prefs.repeat);
  }, []);

  useEffect(() => write(KEYS.liked, liked), [liked]);
  useEffect(() => write(KEYS.playlists, playlists), [playlists]);
  useEffect(() => write(KEYS.recent, recent), [recent]);
  useEffect(() => write(KEYS.prefs, { volume, shuffle, repeat }), [volume, shuffle, repeat]);

  // ---- youtube iframe api ----
  useEffect(() => {
    const boot = () => {
      if (!hostRef.current || playerRef.current || !window.YT?.Player) return;
      playerRef.current = new window.YT.Player(hostRef.current, {
        height: "1",
        width: "1",
        playerVars: { autoplay: 1, controls: 0, disablekb: 1, modestbranding: 1, playsinline: 1, rel: 0 },
        events: {
          onReady: () => {
            setReady(true);
            playerRef.current?.setVolume(Math.round(volume * 100));
            if (pendingRef.current) {
              playerRef.current?.loadVideoById(pendingRef.current);
              pendingRef.current = null;
            }
          },
          onStateChange: (e: any) => {
            if (e.data === 1) setPlaying(true);
            if (e.data === 2) setPlaying(false);
            if (e.data === 0) nextRef.current?.(true);
          },
        },
      });
    };

    if (window.YT?.Player) {
      boot();
    } else {
      window.onYouTubeIframeAPIReady = boot;
      if (!document.getElementById("yt-iframe-api")) {
        const s = document.createElement("script");
        s.id = "yt-iframe-api";
        s.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(s);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- load on track change ----
  useEffect(() => {
    if (!current) return;
    const p = playerRef.current;
    if (p?.loadVideoById) p.loadVideoById(current.id);
    else pendingRef.current = current.id;
    setProgress(0);
    setDuration(current.duration || 0);
    setPlaying(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, nonce]);

  // ---- progress ticker ----
  useEffect(() => {
    const id = setInterval(() => {
      const p = playerRef.current;
      if (!p?.getCurrentTime) return;
      const t = p.getCurrentTime() || 0;
      const d = p.getDuration?.() || 0;
      setProgress(t);
      if (d > 0) setDuration(d);
    }, 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    p.setVolume?.(Math.round(volume * 100));
    if (muted) p.mute?.();
    else p.unMute?.();
  }, [volume, muted]);

  // ---- media session ----
  useEffect(() => {
    if (!("mediaSession" in navigator) || !current) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title,
      artist: current.artist,
      album: "Spotijew",
      artwork: [{ src: current.thumbnail, sizes: "320x180", type: "image/jpeg" }],
    });
    navigator.mediaSession.setActionHandler("play", () => toggle());
    navigator.mediaSession.setActionHandler("pause", () => toggle());
    navigator.mediaSession.setActionHandler("nexttrack", () => next());
    navigator.mediaSession.setActionHandler("previoustrack", () => prev());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  // ---- core transport ----
  const playAt = useCallback((list: MusicTrack[], start: number) => {
    if (!list.length) return;
    const i = Math.min(Math.max(start, 0), list.length - 1);
    setQueue(list);
    setIndex(i);
    setNonce((n) => n + 1);
    setRecent((prev) => [list[i], ...prev.filter((t) => t.id !== list[i].id)].slice(0, 50));
  }, []);

  const playTrack = useCallback(
    (track: MusicTrack, list?: MusicTrack[]) => {
      const l = list?.length ? list : [track];
      playAt(l, Math.max(0, l.findIndex((t) => t.id === track.id)));
    },
    [playAt]
  );

  const playList = useCallback((list: MusicTrack[], start = 0) => playAt(list, start), [playAt]);

  const toggle = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (playing) p.pauseVideo?.();
    else p.playVideo?.();
  }, [playing]);

  const next = useCallback(
    (auto = false) => {
      const { queue: q, index: i, shuffle: sh, repeat: rp } = stateRef.current;
      if (!q.length) return;
      if (auto && rp === "one") {
        playerRef.current?.seekTo?.(0, true);
        playerRef.current?.playVideo?.();
        return;
      }
      let target = i + 1;
      if (sh && q.length > 1) {
        do {
          target = Math.floor(Math.random() * q.length);
        } while (target === i);
      }
      if (target >= q.length) {
        if (rp === "all") target = 0;
        else {
          setIndex(q.length - 1);
          playerRef.current?.pauseVideo?.();
          setPlaying(false);
          return;
        }
      }
      setIndex(target);
      setNonce((n) => n + 1);
    },
    []
  );

  const nextRef = useRef(next);
  nextRef.current = next;

  const prev = useCallback(() => {
    const { queue: q, index: i } = stateRef.current;
    if (!q.length) return;
    if ((playerRef.current?.getCurrentTime?.() || 0) > 4) {
      playerRef.current?.seekTo?.(0, true);
      return;
    }
    const target = i - 1 < 0 ? 0 : i - 1;
    setIndex(target);
    setNonce((n) => n + 1);
  }, []);

  const seek = useCallback((sec: number) => {
    playerRef.current?.seekTo?.(sec, true);
    setProgress(sec);
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    if (v > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const cycleRepeat = useCallback(
    () => setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off")),
    []
  );

  const toggleLike = useCallback((track: MusicTrack) => {
    setLiked((prev) =>
      prev.some((t) => t.id === track.id)
        ? prev.filter((t) => t.id !== track.id)
        : [track, ...prev]
    );
  }, []);

  const isLiked = useCallback((id: string) => liked.some((t) => t.id === id), [liked]);

  const createPlaylist = useCallback((name: string) => {
    const clean = name.trim();
    if (!clean) return null;
    const pl: Playlist = {
      id: `pl_${Date.now().toString(36)}`,
      name: clean.slice(0, 60),
      createdAt: Date.now(),
      tracks: [],
    };
    setPlaylists((prev) => [pl, ...prev]);
    return pl;
  }, []);

  const addToPlaylist = useCallback((id: string, track: MusicTrack) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === id && !p.tracks.some((t) => t.id === track.id)
          ? { ...p, tracks: [...p.tracks, track] }
          : p
      )
    );
  }, []);

  const removeFromPlaylist = useCallback((id: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((p) => (p.id === id ? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId) } : p))
    );
  }, []);

  const deletePlaylist = useCallback((id: string) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const playQueueAt = useCallback(
    (i: number) => {
      setIndex(i);
      setNonce((n) => n + 1);
    },
    []
  );

  const clearQueue = useCallback(() => {
    setQueue([]);
    setIndex(0);
    playerRef.current?.stopVideo?.();
    setPlaying(false);
    setProgress(0);
  }, []);

  // ---- keyboard ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (e.code === "Space") {
        e.preventDefault();
        toggle();
      } else if (e.code === "ArrowRight" && e.shiftKey) next();
      else if (e.code === "ArrowLeft" && e.shiftKey) prev();
      else if (e.code === "KeyM") toggleMute();
      else if (e.code === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, next, prev, toggleMute]);

  const value = useMemo<MusicContext>(
    () => ({
      queue,
      current,
      index,
      playing,
      progress,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      liked,
      playlists,
      recent,
      expanded,
      setExpanded,
      playTrack,
      playList,
      toggle,
      next,
      prev,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      toggleLike,
      isLiked,
      createPlaylist,
      addToPlaylist,
      removeFromPlaylist,
      deletePlaylist,
      playQueueAt,
      clearQueue,
    }),
    [
      queue, current, index, playing, progress, duration, volume, muted, shuffle, repeat,
      liked, playlists, recent, expanded, playTrack, playList, toggle, next, prev, seek,
      setVolume, toggleMute, toggleShuffle, cycleRepeat, toggleLike, isLiked,
      createPlaylist, addToPlaylist, removeFromPlaylist, deletePlaylist, playQueueAt, clearQueue,
    ]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="fixed bottom-0 left-0 h-px w-px overflow-hidden opacity-0" aria-hidden>
        <div ref={hostRef} />
      </div>
    </Ctx.Provider>
  );
}
