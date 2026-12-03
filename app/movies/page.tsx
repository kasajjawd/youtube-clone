"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Film, Search, Tv } from "lucide-react";
import MediaCard from "@/components/MediaCard";
import type { MediaItem } from "@/lib/media";

const GENRES = {
  movies: [
    ["", "Popular"], ["action", "Action"], ["comedy", "Comedy"], ["drama", "Drama"],
    ["horror", "Horror"], ["scifi", "Sci-Fi"], ["thriller", "Thriller"],
    ["animation", "Animation"], ["romance", "Romance"], ["documentary", "Docs"],
  ],
  series: [
    ["", "Popular"], ["drama", "Drama"], ["comedy", "Comedy"], ["crime", "Crime"],
    ["scifi", "Sci-Fi"], ["animation", "Animation"], ["reality", "Reality"],
    ["documentary", "Docs"],
  ],
} as const;

function Browse() {
  const router = useRouter();
  const sp = useSearchParams();

  const tab: "movies" | "series" = sp.get("tab") === "series" ? "series" : "movies";
  const q = sp.get("q") || "";
  const genre = sp.get("genre") || "";

  const [input, setInput] = useState(q);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [needsKey, setNeedsKey] = useState(false);

  const update = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    router.replace(`/movies?${p.toString()}`);
  };

  const url = (pg: number) => `/api/${tab}?q=${encodeURIComponent(q)}&genre=${genre}&page=${pg}`;

  useEffect(() => setInput(q), [q]);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError("");
    setNeedsKey(false);
    setItems([]);
    setPage(1);
    fetch(url(1), { signal: ctrl.signal })
      .then(async (r) => {
        const d = await r.json();
        if (d.code === "NO_TMDB") setNeedsKey(true);
        setItems(d.items || []);
        setTotal(d.total || 0);
        if (d.error && d.code !== "NO_TMDB") setError(d.error);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError("Could not reach the catalog.");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, q, genre]);

  const loadMore = async () => {
    setMore(true);
    try {
      const d = await (await fetch(url(page + 1))).json();
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id));
        return [...prev, ...(d.items || []).filter((i: MediaItem) => !seen.has(i.id))];
      });
      setPage(page + 1);
    } catch {
      setError("Could not load more.");
    }
    setMore(false);
  };

  const chip = (active: boolean) =>
    `px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${
      active ? "bg-white text-black" : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
    }`;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex gap-2">
          <button
            onClick={() => update({ tab: null, genre: null })}
            className={`${chip(tab === "movies")} flex items-center gap-1.5`}
          >
            <Film className="w-4 h-4" /> Movies
          </button>
          <button
            onClick={() => update({ tab: "series", genre: null })}
            className={`${chip(tab === "series")} flex items-center gap-1.5`}
          >
            <Tv className="w-4 h-4" /> Series
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: input.trim() || null });
          }}
          className="flex flex-1 min-w-[220px] max-w-md ml-auto"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Search ${tab}...`}
            className="w-full bg-[#121212] border border-zinc-700 rounded-l-full px-4 py-1.5 text-sm focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="bg-zinc-800 border border-l-0 border-zinc-700 rounded-r-full px-4 hover:bg-zinc-700"
          >
            <Search className="w-4 h-4 text-zinc-300" />
          </button>
        </form>
      </div>

      {needsKey ? (
        <div className="border border-emerald-700/60 bg-emerald-950/30 rounded-2xl p-5 text-sm">
          <p className="font-semibold text-emerald-300 mb-1">One thing first: a TMDB key</p>
          <p className="text-zinc-300">
            The catalog runs on TMDB — free, takes a minute. Grab a key at{" "}
            <a
              href="https://www.themoviedb.org/settings/api"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 underline"
            >
              themoviedb.org/settings/api
            </a>
            , then set <code className="bg-black/40 px-1 rounded">TMDB_API_KEY</code> in{" "}
            <code className="bg-black/40 px-1 rounded">.env.local</code> and restart.
          </p>
        </div>
      ) : q ? (
        <p className="text-xs text-zinc-400 mb-4">
          Results for <span className="text-white font-semibold">&ldquo;{q}&rdquo;</span>{" "}
          <button onClick={() => update({ q: null })} className="text-emerald-400 hover:underline ml-1">
            Clear
          </button>
        </p>
      ) : (
        <div className="flex gap-2 overflow-x-auto pb-4 mb-2">
          {GENRES[tab].map(([id, label]) => (
            <button
              key={id || "popular"}
              onClick={() => update({ genre: id || null })}
              className={chip(genre === id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-[2/3] bg-zinc-800 rounded-xl" />
              <div className="h-4 bg-zinc-800 rounded mt-3 w-3/4" />
            </div>
          ))}
        </div>
      ) : error && items.length === 0 ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : items.length === 0 ? (
        !needsKey && <p className="text-sm text-zinc-400">Nothing found. Try another search.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 gap-y-6">
            {items.map((item) => (
              <MediaCard key={`${item.type}-${item.id}`} item={item} />
            ))}
          </div>
          {items.length < total && (
            <div className="flex justify-center mt-8">
              <button
                onClick={loadMore}
                disabled={more}
                className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-60 px-6 py-2 rounded-full text-sm font-medium"
              >
                {more ? "Loading..." : "Load more"}
              </button>
            </div>
          )}
        </>
      )}

      <p className="text-[11px] text-zinc-500 mt-10 leading-relaxed">
        Metadata from TMDB. Video is served by third-party embed resolvers, so a title plays as long
        as one of the listed servers has a copy.
      </p>
    </div>
  );
}

export default function MoviesPage() {
  return (
    <Suspense fallback={null}>
      <Browse />
    </Suspense>
  );
}
