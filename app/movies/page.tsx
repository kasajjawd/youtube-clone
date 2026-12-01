"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Film, Search, Tv } from "lucide-react";
import MediaCard from "@/components/MediaCard";
import type { MediaItem } from "@/lib/media";

const SORTS = {
  movies: [
    { id: "popular", label: "Popular" },
    { id: "action", label: "Action" },
    { id: "comedy", label: "Comedy" },
    { id: "drama", label: "Drama" },
    { id: "horror", label: "Horror" },
    { id: "scifi", label: "Sci-Fi" },
    { id: "family", label: "Family" },
  ],
  series: [
    { id: "top", label: "Top shows" },
    { id: "airing", label: "Airing now" },
  ],
};

function Browse() {
  const router = useRouter();
  const sp = useSearchParams();

  const tab: "movies" | "series" = sp.get("tab") === "series" ? "series" : "movies";
  const q = sp.get("q") || "";
  // Series now defaults to "top" (more reliable)
  const sort = sp.get("sort") || SORTS[tab][0].id;

  const [input, setInput] = useState(q);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const update = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    router.replace(`/movies?${p.toString()}`);
  };

  const url = (pg: number) =>
    `/api/${tab === "movies" ? "movies" : "series"}?q=${encodeURIComponent(q)}&sort=${sort}&page=${pg}`;

  useEffect(() => setInput(q), [q]);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError("");
    setItems([]);
    setPage(1);
    fetch(url(1), { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => {
        setItems(d.items || []);
        setTotal(d.total || 0);
        if (d.error) setError(d.error);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError("Something went wrong. Please try again.");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, q, sort]);

  const loadMore = async () => {
    setLoadingMore(true);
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
    setLoadingMore(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    update({ q: input.trim() || null });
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
            onClick={() => update({ tab: null, sort: null })}
            className={`${chip(tab === "movies")} flex items-center gap-1.5`}
          >
            <Film className="w-4 h-4" /> Movies
          </button>
          <button
            onClick={() => update({ tab: "series", sort: null })}
            className={`${chip(tab === "series")} flex items-center gap-1.5`}
          >
            <Tv className="w-4 h-4" /> Series
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-1 min-w-[220px] max-w-md ml-auto">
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

      {q ? (
        <p className="text-xs text-zinc-400 mb-4">
          Results for <span className="text-white font-semibold">&ldquo;{q}&rdquo;</span>{" "}
          <button onClick={() => update({ q: null })} className="text-emerald-400 hover:underline ml-1">
            Clear
          </button>
        </p>
      ) : (
        <div className="flex gap-2 overflow-x-auto pb-4 mb-2">
          {SORTS[tab].map((s) => (
            <button key={s.id} onClick={() => update({ sort: s.id })} className={chip(sort === s.id)}>
              {s.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className={`bg-zinc-800 rounded-xl ${tab === "movies" ? "aspect-[4/3]" : "aspect-[2/3]"}`} />
              <div className="h-4 bg-zinc-800 rounded mt-3 w-3/4" />
              <div className="h-3 bg-zinc-800 rounded mt-2 w-1/2" />
            </div>
          ))}
        </div>
      ) : error && items.length === 0 ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-zinc-400">
          {tab === "movies"
            ? "No full-length movies found. Try a different search."
            : "Nothing found. Try a different search."}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-x-4 gap-y-6">
            {items.map((item) => (
              <MediaCard key={`${item.type}-${item.id}`} item={item} />
            ))}
          </div>

          {items.length < total && (
            <div className="flex justify-center mt-8">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-60 px-6 py-2 rounded-full text-sm font-medium"
              >
                {loadingMore ? "Loading..." : "Load more"}
              </button>
            </div>
          )}
        </>
      )}

      <p className="text-[11px] text-zinc-500 mt-10 leading-relaxed">
        {tab === "movies" ? (
          <>
            Full-length movies found on YouTube and played in YouTube&apos;s own embedded player.
            Availability depends on what uploaders allow; some titles may not be embeddable.
          </>
        ) : (
          <>
            Series info from TVmaze. Episodes play in-page when a full-length upload can be
            found on YouTube; otherwise the episode shows as unavailable.
          </>
        )}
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
