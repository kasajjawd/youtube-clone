"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import EmbedPlayer from "@/components/EmbedPlayer";
import type { StreamTarget } from "@/lib/stream";

interface Movie {
  id: string;
  title: string;
  channel: string;
  channelUrl?: string;
  watchUrl: string;
}

export default function MovieDetailPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(String(params.id));
  const [movie, setMovie] = useState<Movie | null>(null);
  const [error, setError] = useState("");
  const [watchUrl, setWatchUrl] = useState("");
  const [imdb, setImdb] = useState("");
  const [streamOn, setStreamOn] = useState(false);

  useEffect(() => {
    setMovie(null);
    setError("");
    setWatchUrl("");
    setStreamOn(false);
    fetch(`/api/movies/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          setError(d.error);
          setWatchUrl(d.watchUrl || "");
        } else setMovie(d);
      })
      .catch(() => setError("Could not load this movie."));
  }, [id]);

  const streamTarget: StreamTarget | null =
    streamOn && /^tt\d{5,10}$/i.test(imdb.trim())
      ? { kind: "movie", imdb: imdb.trim(), title: movie?.title }
      : null;

  return (
    <div className="max-w-5xl mx-auto">
      <Link
        href="/movies"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Movies &amp; Series
      </Link>

      {error ? (
        <div>
          <p className="text-sm text-red-400">{error}</p>
          {watchUrl && (
            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-emerald-400 hover:underline mt-3"
            >
              Open on YouTube <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      ) : !movie ? (
        <div className="animate-pulse">
          <div className="aspect-video bg-zinc-800 rounded-xl" />
          <div className="h-6 bg-zinc-800 rounded mt-4 w-1/2" />
        </div>
      ) : (
        <>
          <EmbedPlayer
            videoId={movie.id}
            title={movie.title}
            stream={streamTarget}
            preferStream={Boolean(streamTarget)}
          />
          <h1 className="text-xl font-bold mt-4">{movie.title}</h1>
          <p className="text-sm text-zinc-400 mt-1">{movie.channel}</p>

          <div className="mt-5 p-4 rounded-xl border border-zinc-800 bg-zinc-900/50">
            <p className="text-sm font-semibold mb-1">Stream providers (vidsrc / multiembed)</p>
            <p className="text-xs text-zinc-500 mb-3">
              Movie list is free YouTube uploads. Paste an IMDb id (tt…) to unlock pirate embeds for
              the same title when available.
            </p>
            <div className="flex flex-wrap gap-2 items-center">
              <input
                value={imdb}
                onChange={(e) => setImdb(e.target.value.trim())}
                placeholder="tt0133093"
                className="bg-[#121212] border border-zinc-700 rounded-lg px-3 py-1.5 text-sm w-40 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => setStreamOn(true)}
                disabled={!/^tt\d{5,10}$/i.test(imdb)}
                className="text-sm font-semibold px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Load stream
              </button>
              {streamOn && (
                <button
                  type="button"
                  onClick={() => setStreamOn(false)}
                  className="text-sm text-zinc-400 hover:text-white"
                >
                  Back to YouTube
                </button>
              )}
            </div>
          </div>

          <a
            href={movie.watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-emerald-400 hover:underline mt-4"
          >
            Open on YouTube <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </>
      )}
    </div>
  );
}
